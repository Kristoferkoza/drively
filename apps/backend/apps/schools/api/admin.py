"""Drively-internal admin API for the schools domain.

Gated on ``IsAdminUser``, not school-scoped: the leakage report is platform-wide and the school it measures must never see it.
"""

from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..selectors.common import get_internal_schools
from ..selectors.course_offers import get_offer_for_admin_review
from ..selectors.funnel_report import build_school_funnel
from ..selectors.leakage import build_leakage_report
from ..serializers.admin import LeakageReportSerializer
from ..serializers.funnel_report import SchoolFunnelSerializer
from ..serializers.pricing import SchoolCourseOfferManagementSerializer
from ..serializers.queries import FunnelWindowQuerySerializer
from ..services.offer_verification import clear_offer_verification, verify_offer


@extend_schema(responses=LeakageReportSerializer)
class LeakageReportView(APIView):
    """Internal leakage report, Drively team only.

    The selector's shape verbatim, with the metrics it cannot yet compute named rather than dropped, and no client schema to keep in sync.
    """

    permission_classes = (IsAdminUser,)

    def get(self, request):
        return Response(build_leakage_report(timezone.now()))


@extend_schema(responses=SchoolFunnelSerializer)
class SchoolFunnelReportView(APIView):
    """One school's discovery funnel, read by the Drively team.

    Per school and never a cross-school ranking, which would be the comparison a school may not see, built one door further in.
    """

    permission_classes = (IsAdminUser,)

    def get(self, request, school_uuid):
        school = get_object_or_404(get_internal_schools(), uuid=school_uuid)
        window_days = read_query(FunnelWindowQuerySerializer, request)["dni"]
        payload = build_school_funnel(school, window_days=window_days)
        return Response(SchoolFunnelSerializer(payload).data)


@extend_schema(request=None, responses={200: SchoolCourseOfferManagementSerializer, 204: None})
class CourseOfferVerificationView(APIView):
    """Marks a course offer as checked by Drively, or withdraws that.

    Not a school-panel endpoint, because the whole value of the badge is that the school cannot award it to itself, and DELETE exists so a wrong check has a way back.
    """

    permission_classes = (IsAdminUser,)

    def _get_offer(self, offer_uuid):
        return get_object_or_404(get_offer_for_admin_review(offer_uuid))

    def post(self, request, offer_uuid):
        offer = verify_offer(offer=self._get_offer(offer_uuid), verified_by=request.user)
        return Response(SchoolCourseOfferManagementSerializer(offer).data)

    def delete(self, request, offer_uuid):
        offer = self._get_offer(offer_uuid)
        updated_fields = clear_offer_verification(offer)
        if updated_fields:
            offer.save(update_fields=[*updated_fields, "updated_at"])
        return Response(SchoolCourseOfferManagementSerializer(offer).data)
