"""Learner inquiry to a school: public intake, panel handling (L26-MKT-01).

Two audiences, two permission stories. The intake is ``AllowAny`` because the
whole point is a learner who has no account yet; the panel side is scoped to the
membership's school, so an inquiry can only ever be read by the school it was
addressed to.
"""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.throttling import AtomicScopedRateThrottle

from ..models import DrivingSchool, SchoolCourseOffer, StudentLead
from ..serializers.student_leads import (
    StudentLeadCreateSerializer,
    StudentLeadListSerializer,
    StudentLeadUpdateSerializer,
)
from ..services.student_leads import (
    assert_offer_has_no_seats,
    build_student_lead_list,
    create_student_lead,
    delete_student_lead,
    set_student_lead_status,
)
from .memberships import get_school_student_management_membership

# A field no human sees and no browser fills. Bots fill everything.
HONEYPOT_FIELD = "website"


@extend_schema(request=StudentLeadCreateSerializer, responses={201: StudentLeadCreateSerializer})
class PublicStudentLeadCreateView(APIView):
    """One inquiry, from a learner who may not have an account.

    Write-only, like the B2B form: nothing about the stored lead comes back, so
    the endpoint cannot be turned into a way of reading who else asked.
    """

    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "student_lead_create"

    def post(self, request, school_uuid):
        if str(request.data.get(HONEYPOT_FIELD) or "").strip():
            # Answer as if it worked. A bot told it failed simply retries
            # without the trap field; a bot told it succeeded stops.
            return Response(status=status.HTTP_201_CREATED)

        # Same visibility rule as the public profile: a school nobody can find
        # is a school nobody can write to either.
        school = get_object_or_404(DrivingSchool, uuid=school_uuid, is_active=True)

        serializer = StudentLeadCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # A queue entry names an offer of this school and only makes sense when
        # that offer is full (L26-MKT-04).
        course_offer = None
        offer_uuid = data.get("courseOfferUuid")
        if offer_uuid:
            course_offer = get_object_or_404(
                SchoolCourseOffer.objects.select_related("category"),
                uuid=offer_uuid,
                school=school,
            )
            assert_offer_has_no_seats(course_offer)

        create_student_lead(
            school,
            name=data["name"],
            category_code=data.get("category", ""),
            phone=data.get("phone", ""),
            email=data.get("email", ""),
            message=data.get("message", ""),
            course_offer=course_offer,
        )
        return Response(status=status.HTTP_201_CREATED)


@extend_schema(responses=StudentLeadListSerializer)
class SchoolStudentLeadListView(APIView):
    """The inquiry queue in the school panel.

    Gated on managing students, the same gate as the office task list: these
    rows name people the front desk is about to call.
    """

    def get(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        include_closed = request.query_params.get("zamkniete") == "1"
        payload = build_student_lead_list(membership, include_closed=include_closed)
        return Response(StudentLeadListSerializer(payload).data)


@extend_schema_view(
    patch=extend_schema(request=StudentLeadUpdateSerializer, responses=StudentLeadListSerializer),
    delete=extend_schema(request=None, responses={204: None}),
)
class SchoolStudentLeadDetailView(APIView):

    def patch(self, request, school_uuid, lead_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        lead = get_object_or_404(
            StudentLead.objects.filter(school=membership.school), uuid=lead_uuid
        )
        serializer = StudentLeadUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        set_student_lead_status(
            lead,
            status=serializer.validated_data["status"],
            actor=request.user,
        )

        include_closed = request.query_params.get("zamkniete") == "1"
        payload = build_student_lead_list(membership, include_closed=include_closed)
        return Response(StudentLeadListSerializer(payload).data)

    def delete(self, request, school_uuid, lead_uuid):
        """Delete one inquiry on the request of the person who left it (QA-WEB-052).

        Same gate as every other action on this row: the front desk that can
        mark an inquiry contacted or closed is the same front desk that can
        erase it. This is independent of the 24-month retention job, which
        only ever reaches inquiries nobody asked about.
        """
        membership = get_school_student_management_membership(request.user, school_uuid)
        lead = get_object_or_404(
            StudentLead.objects.filter(school=membership.school), uuid=lead_uuid
        )
        delete_student_lead(lead)
        return Response(status=status.HTTP_204_NO_CONTENT)
