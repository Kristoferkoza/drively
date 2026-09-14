from datetime import timedelta

from django.utils import timezone
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query

from ..capabilities import has_capability
from ..serializers.instructor_settlements import (
    InstructorHourlyRateSerializer,
    InstructorSettlementsSerializer,
)
from ..serializers.queries import InstructorSettlementsQuerySerializer
from ..services.instructor_settlements import (
    build_instructor_settlements,
    set_instructor_hourly_rate,
)
from .memberships import get_school_lesson_membership


@extend_schema_view(
    get=extend_schema(responses=InstructorSettlementsSerializer),
    post=extend_schema(
        request=InstructorHourlyRateSerializer, responses=InstructorSettlementsSerializer
    ),
)
class SchoolInstructorSettlementsView(APIView):
    """Hours and, for finance roles, amounts owed per instructor.

    Reading hours is part of running lessons and reading money is not, so the service decides which this membership gets and the panel renders it.
    """

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        today = timezone.localdate()
        default_from = today.replace(day=1)
        query = read_query(InstructorSettlementsQuerySerializer, request)
        date_from = query.get("dateFrom") or default_from
        date_to = query.get("dateTo") or today
        if date_to < date_from:
            date_to = date_from

        payload = build_instructor_settlements(membership, date_from=date_from, date_to=date_to)
        return Response(InstructorSettlementsSerializer(payload).data)

    def post(self, request, school_uuid):
        """Agree an hourly rate. A rate is money, so it needs the finance gate."""
        membership = get_school_lesson_membership(request.user, school_uuid)
        if not has_capability(membership, "finances:manage"):
            raise PermissionDenied(
                "Stawki instruktorów ustala osoba z dostępem do finansów.",
                code="finance_access_required",
            )

        serializer = InstructorHourlyRateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        set_instructor_hourly_rate(
            serializer.validated_data["instructorUuid"],
            membership=membership,
            hourly_rate=serializer.validated_data.get("hourlyRate"),
        )

        today = timezone.localdate()
        payload = build_instructor_settlements(
            membership,
            date_from=today.replace(day=1) - timedelta(days=0),
            date_to=today,
        )
        return Response(InstructorSettlementsSerializer(payload).data)
