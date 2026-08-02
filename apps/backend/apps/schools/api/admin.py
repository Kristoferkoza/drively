"""Drively-internal admin API for the schools domain.

Gated on ``IsAdminUser`` (``user.is_staff``), the same door the payments and
driver-zone admin surfaces use. This is not a school-scoped panel endpoint: the
leakage report is platform-wide and the school it measures must never see it.
"""

from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DrivingSchool, SchoolCourseOffer
from ..selectors.funnel_report import build_school_funnel, resolve_window_days
from ..selectors.leakage import build_leakage_report
from ..serializers.admin import LeakageReportSerializer
from ..serializers.funnel_report import SchoolFunnelSerializer
from ..serializers.pricing import SchoolCourseOfferManagementSerializer
from ..services.offer_verification import clear_offer_verification, verify_offer


@extend_schema(responses=LeakageReportSerializer)
class LeakageReportView(APIView):
    """Internal leakage report (AN-08 slice 2), Drively team only.

    Returns the three metrics computable on today's schema plus the two that
    wait on Phase 8, so the payload is honest about what it cannot yet measure.
    The response is the report shape built by the selector; there is no client
    schema to keep in sync because no web or mobile client consumes it.
    """

    permission_classes = (IsAdminUser,)

    def get(self, request):
        return Response(build_leakage_report(timezone.now()))


@extend_schema(responses=SchoolFunnelSerializer)
class SchoolFunnelReportView(APIView):
    """One school's discovery funnel, read by the Drively team (L26-AN-04).

    The same report the school sees in its own panel, reachable per school for
    whoever is helping it. It is deliberately not a cross-school ranking: the
    owner's ruling is that a school sees its own funnel and nothing else, and a
    league table here would be the same comparison built one door further in.
    """

    permission_classes = (IsAdminUser,)

    def get(self, request, school_uuid):
        school = get_object_or_404(DrivingSchool, uuid=school_uuid)
        window_days = resolve_window_days(request.query_params.get("dni"))
        payload = build_school_funnel(school, window_days=window_days)
        return Response(SchoolFunnelSerializer(payload).data)


@extend_schema(request=None, responses={200: SchoolCourseOfferManagementSerializer, 204: None})
class CourseOfferVerificationView(APIView):
    """Marks a course offer as checked by Drively, or withdraws that (SUPPLY-03).

    Deliberately not a school-panel endpoint. The whole value of the badge is
    that the school cannot award it to itself; putting this behind the same door
    as the school's own pricing screen would make "zweryfikowana" mean nothing.

    POST stamps the offer with the reviewer and the moment. DELETE withdraws it,
    for when a check turns out to have been wrong - which has to be possible, or
    the only way back is editing the offer to trip the automatic reset.
    """

    permission_classes = (IsAdminUser,)

    def _get_offer(self, offer_uuid):
        return get_object_or_404(
            SchoolCourseOffer.objects.select_related("school", "category").prefetch_related(
                "variants",
                "scope_items",
            ),
            uuid=offer_uuid,
        )

    def post(self, request, offer_uuid):
        offer = verify_offer(offer=self._get_offer(offer_uuid), verified_by=request.user)
        return Response(SchoolCourseOfferManagementSerializer(offer).data)

    def delete(self, request, offer_uuid):
        offer = self._get_offer(offer_uuid)
        updated_fields = clear_offer_verification(offer)
        if updated_fields:
            offer.save(update_fields=[*updated_fields, "updated_at"])
        return Response(SchoolCourseOfferManagementSerializer(offer).data)
