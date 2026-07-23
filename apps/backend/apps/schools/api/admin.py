"""Drively-internal admin API for the schools domain.

Gated on ``IsAdminUser`` (``user.is_staff``), the same door the payments and
driver-zone admin surfaces use. This is not a school-scoped panel endpoint: the
leakage report is platform-wide and the school it measures must never see it.
"""

from django.utils import timezone
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.leakage import build_leakage_report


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
