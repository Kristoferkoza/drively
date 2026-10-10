from django.http import Http404
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    CourseEnrollment,
    DrivingHourBalance,
)
from ..permissions import has_school_permission
from ..selectors.availability import get_school_instructor_or_404
from ..selectors.object_scope import instructor_within_branch_scope
from ..selectors.service_orders import get_scoped_active_hour_balances
from ..selectors.students import get_scoped_active_enrollments
from ..selectors.vehicles import get_scoped_bookable_vehicles
from ..serializers.availability import (
    InstructorLessonSlotQuerySerializer,
    InstructorLessonSlotResponseSerializer,
)
from ..services.lesson_slots import build_instructor_lesson_slot_days
from .memberships import get_school_lesson_membership


@extend_schema(responses=InstructorLessonSlotResponseSerializer)
class SchoolDrivingLessonAvailableSlotListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = InstructorLessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        instructor = get_school_instructor_or_404(membership.school, data["instructorUuid"])
        if not has_school_permission(instructor, "canTeachLessons"):
            raise ValidationError(
                {"instructorUuid": "Wybrany pracownik nie prowadzi lekcji."},
                code="not_an_instructor",
            )
        if not has_school_permission(membership, "canManageLessons") and instructor != membership:
            raise PermissionDenied(
                "Możesz przeglądać tylko własne wolne terminy lekcji.", code="not_own_slots"
            )
        # Managing lessons opens other instructors' weeks; the stored scope says
        # which ones. A branch office reaches its branch, not the whole school.
        if not instructor_within_branch_scope(membership, instructor):
            raise Http404

        student_source = None
        student_user = None
        if data.get("enrollmentUuid"):
            # The learner's other lessons shape the answer, so naming one is
            # reading their timetable: only a learner this membership may see.
            student_source = get_object_or_404(
                get_scoped_active_enrollments(membership),
                uuid=data["enrollmentUuid"],
            )
            student_user = student_source.user
        elif data.get("drivingHourBalanceUuid"):
            student_source = get_object_or_404(
                get_scoped_active_hour_balances(membership),
                uuid=data["drivingHourBalanceUuid"],
            )
            student_user = student_source.user

        vehicle = None
        if data.get("vehicleUuid"):
            vehicle = get_object_or_404(
                get_scoped_bookable_vehicles(membership),
                uuid=data["vehicleUuid"],
            )

        payload = {
            "instructorUuid": instructor.user.uuid,
            "vehicleUuid": vehicle.uuid if vehicle else None,
            "enrollmentUuid": (
                student_source.uuid if isinstance(student_source, CourseEnrollment) else None
            ),
            "drivingHourBalanceUuid": (
                student_source.uuid if isinstance(student_source, DrivingHourBalance) else None
            ),
            "dateFrom": data["dateFrom"],
            "dateTo": data["dateTo"],
            "durationMinutes": data["durationMinutes"],
            "stepMinutes": data["stepMinutes"],
            "days": build_instructor_lesson_slot_days(
                school=membership.school,
                instructor=instructor,
                date_from=data["dateFrom"],
                date_to=data["dateTo"],
                duration_minutes=data["durationMinutes"],
                step_minutes=data["stepMinutes"],
                vehicle=vehicle,
                student_user=student_user,
                student_source=student_source,
            ),
        }
        response_serializer = InstructorLessonSlotResponseSerializer(payload)
        return Response(response_serializer.data)
