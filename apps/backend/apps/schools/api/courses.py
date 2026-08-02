from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import InstructorAssignmentProposal
from ..selectors.course_offers import active_course_offers
from ..selectors.students import get_user_course_enrollments
from ..serializers.enrollments.create import CourseEnrollmentCreateSerializer
from ..serializers.enrollments.read import CourseEnrollmentSerializer
from ..serializers.instructor_proposals import (
    InstructorAssignmentProposalResponseSerializer,
)
from ..serializers.readiness import CourseReadinessSerializer
from ..services.instructor_proposals import (
    expire_user_instructor_assignment_proposals,
    respond_to_instructor_assignment_proposal,
)
from ..services.lessons import expire_unconfirmed_lesson_proposals
from ..services.readiness import build_readiness_payload


class MyCourseEnrollmentListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer

    def list(self, request, *args, **kwargs):
        expire_user_instructor_assignment_proposals(request.user)
        expire_unconfirmed_lesson_proposals()
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


class MyCourseEnrollmentDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def retrieve(self, request, *args, **kwargs):
        expire_user_instructor_assignment_proposals(request.user)
        expire_unconfirmed_lesson_proposals()
        return super().retrieve(request, *args, **kwargs)

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


@extend_schema(
    request=InstructorAssignmentProposalResponseSerializer,
    responses=CourseEnrollmentSerializer,
)
class MyCourseInstructorProposalResponseView(APIView):
    permission_classes = (IsAuthenticated,)

    def patch(self, request, course_uuid, proposal_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        proposal = get_object_or_404(
            InstructorAssignmentProposal.objects.select_related(
                "enrollment",
                "enrollment__school",
                "previous_assigned_instructor",
                "proposed_instructor",
                "proposed_instructor__user",
            ),
            uuid=proposal_uuid,
            enrollment=enrollment,
            school=enrollment.school,
        )
        serializer = InstructorAssignmentProposalResponseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        respond_to_instructor_assignment_proposal(
            proposal,
            accepted=serializer.validated_data["accepted"],
            response_note=serializer.validated_data.get("responseNote", ""),
            responded_by=request.user,
        )

        refreshed = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        response_serializer = CourseEnrollmentSerializer(refreshed)
        return Response(response_serializer.data)


@extend_schema(responses=CourseReadinessSerializer)
class MyCourseReadinessView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user).prefetch_related(
                "documents__attachments__uploaded_by"
            ),
            uuid=course_uuid,
        )
        serializer = CourseReadinessSerializer(build_readiness_payload(enrollment))
        return Response(serializer.data)


@extend_schema(
    request=CourseEnrollmentCreateSerializer, responses={201: CourseEnrollmentSerializer}
)
class CourseOfferEnrollmentCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        offer = get_object_or_404(active_course_offers(), uuid=course_uuid)
        serializer = CourseEnrollmentCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "offer": offer,
            },
        )
        serializer.is_valid(raise_exception=True)
        enrollment = serializer.save()
        return Response(
            serializer.to_representation(enrollment),
            status=status.HTTP_201_CREATED,
        )
