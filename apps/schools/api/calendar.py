from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolStaffMembership
from ..permissions import has_any_school_permission
from ..serializers.calendar import (
    SchoolCalendarRangeQuerySerializer,
    SchoolCalendarRangeResponseSerializer,
)
from ..services.calendar import (
    build_school_calendar_range,
    get_calendar_teaching_instructors,
)
from ..services.lessons import expire_unconfirmed_lesson_proposals
from .memberships import get_school_calendar_membership

CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS = (
    "canManageAvailability",
    "canManageLessons",
    "canViewStaff",
    "canManageStaff",
)


class SchoolCalendarRangeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        expire_unconfirmed_lesson_proposals()
        membership = get_school_calendar_membership(request.user, school_uuid)
        query_serializer = SchoolCalendarRangeQuerySerializer(
            data=request.query_params,
        )
        query_serializer.is_valid(raise_exception=True)
        query = query_serializer.validated_data

        instructors = self._resolve_instructors(membership, query.get("instructorUuid"))
        payload = build_school_calendar_range(
            membership.school,
            membership,
            query["dateFrom"],
            query["dateTo"],
            instructors,
        )
        response_serializer = SchoolCalendarRangeResponseSerializer(payload)
        return Response(response_serializer.data)

    def _resolve_instructors(self, membership, instructor_uuid):
        can_view_all = has_any_school_permission(
            membership,
            CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS,
        )
        if instructor_uuid:
            instructor = get_object_or_404(
                SchoolStaffMembership.objects.select_related("user"),
                school=membership.school,
                user__uuid=instructor_uuid,
                is_active=True,
            )
            if not instructor.permissions.get("canTeachLessons"):
                raise ValidationError(
                    "Wybrany pracownik nie prowadzi jazd w tej szkole."
                )
            if not can_view_all and instructor.id != membership.id:
                raise PermissionDenied(
                    "Możesz przeglądać tylko swój kalendarz instruktora."
                )
            return [instructor]

        if can_view_all:
            return get_calendar_teaching_instructors(membership.school)

        if membership.permissions.get("canTeachLessons"):
            return [membership]

        raise PermissionDenied(
            "Wybierz instruktora, którego kalendarz chcesz wyświetlić."
        )
