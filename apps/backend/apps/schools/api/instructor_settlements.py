from datetime import date, timedelta

from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..capabilities import has_capability
from ..serializers.instructor_settlements import (
    InstructorHourlyRateSerializer,
    InstructorSettlementsSerializer,
)
from ..services.instructor_settlements import (
    build_instructor_settlements,
    set_instructor_hourly_rate,
)
from .memberships import get_school_lesson_membership


def _parse_date(raw, fallback):
    try:
        return date.fromisoformat(raw) if raw else fallback
    except ValueError:
        return fallback


@extend_schema_view(
    get=extend_schema(responses=InstructorSettlementsSerializer),
    post=extend_schema(
        request=InstructorHourlyRateSerializer, responses=InstructorSettlementsSerializer
    ),
)
class SchoolInstructorSettlementsView(APIView):
    """Hours and, for finance roles, amounts owed per instructor (L26-FIN-03).

    Reading hours is part of running lessons; reading money is not. The service
    decides which of the two this membership gets — the panel only renders what
    it was given.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        today = timezone.localdate()
        default_from = today.replace(day=1)
        date_from = _parse_date(request.query_params.get("dateFrom"), default_from)
        date_to = _parse_date(request.query_params.get("dateTo"), today)
        if date_to < date_from:
            date_to = date_from

        payload = build_instructor_settlements(membership, date_from=date_from, date_to=date_to)
        return Response(InstructorSettlementsSerializer(payload).data)

    def post(self, request, school_uuid):
        """Agree an hourly rate. A rate is money, so it needs the finance gate."""
        membership = get_school_lesson_membership(request.user, school_uuid)
        if not has_capability(membership, "finances:manage"):
            raise PermissionDenied("Stawki instruktorów ustala osoba z dostępem do finansów.")

        serializer = InstructorHourlyRateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        set_instructor_hourly_rate(
            serializer.validated_data["instructorUuid"],
            school=membership.school,
            hourly_rate=serializer.validated_data.get("hourlyRate"),
        )

        today = timezone.localdate()
        payload = build_instructor_settlements(
            membership,
            date_from=today.replace(day=1) - timedelta(days=0),
            date_to=today,
        )
        return Response(InstructorSettlementsSerializer(payload).data)
