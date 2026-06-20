from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import has_school_permission
from ..selectors.availability import get_instructor_availability_profile
from ..serializers.availability import (
    InstructorLessonSlotQuerySerializer,
    InstructorLessonSlotResponseSerializer,
)
from ..services.lesson_slots import build_instructor_lesson_slot_days
from .memberships import get_school_lesson_membership


class SchoolDrivingLessonAvailableSlotListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = InstructorLessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        instructor = get_instructor_availability_profile(
            membership.school,
            data["instructorUuid"],
        )
        if not has_school_permission(instructor, "canTeachLessons"):
            raise ValidationError(
                {"instructorUuid": "Wybrany pracownik nie prowadzi lekcji."}
            )
        if not has_school_permission(membership, "canManageLessons") and instructor != membership:
            raise PermissionDenied(
                "Możesz przeglądać tylko własne wolne terminy lekcji."
            )

        student_source = None
        student_user = None
        if data.get("enrollmentUuid"):
            student_source = get_object_or_404(
                CourseEnrollment.objects.select_related("user"),
                school=membership.school,
                uuid=data["enrollmentUuid"],
                status=CourseEnrollmentStatus.ACTIVE,
            )
            student_user = student_source.user
        elif data.get("drivingHourBalanceUuid"):
            student_source = get_object_or_404(
                DrivingHourBalance.objects.select_related("user"),
                school=membership.school,
                uuid=data["drivingHourBalanceUuid"],
                status=DrivingHourBalanceStatus.ACTIVE,
            )
            student_user = student_source.user

        vehicle = None
        if data.get("vehicleUuid"):
            vehicle = get_object_or_404(
                SchoolVehicle,
                school=membership.school,
                uuid=data["vehicleUuid"],
                status=SchoolVehicleStatus.ACTIVE,
                is_active=True,
            )

        payload = {
            "instructorUuid": instructor.user.uuid,
            "vehicleUuid": vehicle.uuid if vehicle else None,
            "enrollmentUuid": (
                student_source.uuid
                if isinstance(student_source, CourseEnrollment)
                else None
            ),
            "drivingHourBalanceUuid": (
                student_source.uuid
                if isinstance(student_source, DrivingHourBalance)
                else None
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
            ),
        }
        response_serializer = InstructorLessonSlotResponseSerializer(payload)
        return Response(response_serializer.data)
