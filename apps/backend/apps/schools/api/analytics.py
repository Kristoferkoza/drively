from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.analytics import build_school_analytics
from ..selectors.funnel_report import build_school_funnel, resolve_window_days
from ..serializers.analytics import SchoolAnalyticsSerializer
from ..serializers.funnel_report import SchoolFunnelSerializer
from .memberships import get_school_student_membership


class SchoolAnalyticsView(APIView):
    """A dozen numbers the owner actually asks about (L26-AN-05).

    Money appears only for finance roles; the rest is operational and visible to
    anyone who may read the student list.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_school_analytics(membership)
        return Response(SchoolAnalyticsSerializer(payload).data)


class SchoolFunnelView(APIView):
    """How many people saw this school, opened it, and bought (L26-AN-04).

    Scoped to the membership's school and to nothing else. The owner's ruling of
    2026-07-31 is that a school sees its own funnel without any market
    comparison: with a dozen schools in a city an average is reversible to a
    single competitor, so there is no benchmark to leak in the first place.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        window_days = resolve_window_days(request.query_params.get("dni"))
        payload = build_school_funnel(membership.school, window_days=window_days)
        return Response(SchoolFunnelSerializer(payload).data)
