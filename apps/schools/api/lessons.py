from datetime import timedelta
from types import SimpleNamespace

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.licensing.models import LicenseCategory
from apps.users.models import UserNotificationType

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..selectors.lessons import apply_school_lesson_filters, get_driving_lesson_queryset
from ..serializers.lessons import (
    DrivingLessonCancelSerializer,
    DrivingLessonCompleteSerializer,
    DrivingLessonNoShowSerializer,
    DrivingLessonSerializer,
    DrivingLessonWriteSerializer,
    MyCourseLessonReservationSerializer,
    MyCourseLessonSlotQuerySerializer,
    MyCourseLessonSlotResponseSerializer,
    SchoolDrivingLessonListResponseSerializer,
)
from ..services.lesson_slots import build_student_course_lesson_slot_days
from ..services.lessons import (
    build_lesson_serializer_context,
    build_lesson_time_label,
    calculate_practice_units_from_time_range,
    can_complete_driving_lesson,
    can_mark_driving_lesson_no_show,
    create_lesson_notification,
    create_staff_lesson_notification,
    get_bookable_course_practice_units,
    get_bookable_driving_hour_units,
    resolve_scheduled_lesson_payload,
    update_enrollment_next_lesson,
)
from .memberships import (
    get_school_lesson_management_membership,
    get_school_lesson_membership,
)


class MyUpcomingDrivingLessonListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DrivingLessonSerializer

    def get_queryset(self):
        limit = get_limit_query_param(self.request)
        return (
            get_driving_lesson_queryset()
            .filter(
                Q(enrollment__user=self.request.user)
                | Q(driving_hour_balance__user=self.request.user),
                status=DrivingLessonStatus.SCHEDULED,
                ends_at__gte=timezone.now(),
            )
            .order_by("starts_at")[:limit]
        )


def _get_user_active_course_or_404(user, course_uuid, *, for_update=False):
    queryset = CourseEnrollment.objects.select_related(
        "school",
        "assigned_instructor",
        "assigned_instructor__user",
    )
    if for_update:
        queryset = queryset.select_for_update(of=("self",))
    return get_object_or_404(
        queryset,
        user=user,
        uuid=course_uuid,
        status=CourseEnrollmentStatus.ACTIVE,
    )


def _get_course_assigned_instructor(enrollment):
    if enrollment.assigned_instructor_id and enrollment.assigned_instructor.is_active:
        return enrollment.assigned_instructor
    raise ValidationError(
        "Szkoła musi najpierw przypisać instruktora, zanim zarezerwujesz jazdę."
    )


def _get_course_category(enrollment):
    return get_object_or_404(
        LicenseCategory,
        code=enrollment.category,
        is_active=True,
    )


def _get_student_booking_vehicle(
    *,
    school,
    category,
    starts_at,
    ends_at,
    vehicle_uuid=None,
):
    vehicles = SchoolVehicle.objects.select_for_update(of=("self",)).filter(
        school=school,
        license_category=category,
        is_active=True,
        status=SchoolVehicleStatus.ACTIVE,
    )
    if vehicle_uuid:
        vehicles = vehicles.filter(uuid=vehicle_uuid)

    for vehicle in vehicles.order_by("brand", "model", "id"):
        conflict_exists = DrivingLesson.objects.filter(
            school=school,
            vehicle=vehicle,
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__lt=ends_at,
            ends_at__gt=starts_at,
        ).exists()
        if not conflict_exists:
            return vehicle

    if vehicle_uuid:
        raise ValidationError(
            {"vehicleUuid": "Wybrany pojazd nie jest już dostępny w tym terminie."}
        )
    raise ValidationError(
        {"vehicleUuid": "Brak wolnego pojazdu dla wybranego terminu."}
    )


class MyCourseLessonAvailableSlotListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = _get_user_active_course_or_404(request.user, course_uuid)
        instructor = _get_course_assigned_instructor(enrollment)
        category = _get_course_category(enrollment)
        if not has_school_permission(instructor, "canTeachLessons"):
            raise ValidationError("Przypisany pracownik nie ma uprawnień instruktora.")
        if enrollment.category not in instructor.categories:
            raise ValidationError(
                "Przypisany instruktor nie prowadzi lekcji w kategorii tego kursu."
            )

        serializer = MyCourseLessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        query = serializer.validated_data
        duration_units = calculate_practice_units_from_time_range(
            timezone.now(),
            timezone.now() + timedelta(minutes=query["durationMinutes"]),
        )
        bookable_units = get_bookable_course_practice_units(enrollment)
        days = []
        if duration_units <= bookable_units:
            days = build_student_course_lesson_slot_days(
                school=enrollment.school,
                instructor=instructor,
                category=category,
                student_user=request.user,
                date_from=query["dateFrom"],
                date_to=query["dateTo"],
                duration_minutes=query["durationMinutes"],
                step_minutes=query["stepMinutes"],
            )

        response_serializer = MyCourseLessonSlotResponseSerializer(
            {
                "courseUuid": enrollment.uuid,
                "instructorUuid": instructor.user.uuid,
                "category": enrollment.category,
                "dateFrom": query["dateFrom"],
                "dateTo": query["dateTo"],
                "durationMinutes": query["durationMinutes"],
                "stepMinutes": query["stepMinutes"],
                "durationPracticeUnits": duration_units,
                "bookablePracticeUnits": bookable_units,
                "days": days,
            }
        )
        return Response(response_serializer.data)


class MyCourseLessonReservationView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, course_uuid):
        enrollment = _get_user_active_course_or_404(
            request.user,
            course_uuid,
            for_update=True,
        )
        instructor = _get_course_assigned_instructor(enrollment)
        category = _get_course_category(enrollment)

        serializer = MyCourseLessonReservationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        # Row locks make the final availability/conflict validation deterministic
        # when two users try to reserve the same instructor or vehicle slot.
        SchoolStaffMembership.objects.select_for_update(of=("self",)).get(
            pk=instructor.pk
        )
        vehicle = _get_student_booking_vehicle(
            school=enrollment.school,
            category=category,
            starts_at=data["startsAt"],
            ends_at=data["endsAt"],
            vehicle_uuid=data.get("vehicleUuid"),
        )

        payload = resolve_scheduled_lesson_payload(
            SimpleNamespace(school=enrollment.school),
            {
                "enrollmentUuid": enrollment.uuid,
                "instructorUuid": instructor.user.uuid,
                "vehicleUuid": vehicle.uuid,
                "category": enrollment.category,
                "startsAt": data["startsAt"],
                "endsAt": data["endsAt"],
                "startLocation": data.get("startLocation", ""),
                "startLocationNote": data.get("startLocationNote", ""),
            },
        )
        lesson = DrivingLesson.objects.create(**payload)
        update_enrollment_next_lesson(enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Zarezerwowano jazdę",
            (
                f"Twoja jazda w {lesson.school.name} została zarezerwowana "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Kursant zarezerwował jazdę",
            (
                f"{get_user_display_name(request.user)} zarezerwował jazdę "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        response_serializer = DrivingLessonSerializer(lesson)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolDrivingLessonOptionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        category = request.query_params.get("category") or request.query_params.get("kategoria")
        enrollments = (
            CourseEnrollment.objects.filter(
                school=membership.school,
                status=CourseEnrollmentStatus.ACTIVE,
            )
            .select_related("user")
            .order_by("user__last_name", "user__first_name", "user__email")
        )
        if category:
            enrollments = enrollments.filter(category=category)

        instructors = (
            SchoolStaffMembership.objects.filter(
                school=membership.school,
                is_active=True,
            )
            .select_related("user")
            .order_by("user__last_name", "user__first_name", "user__email")
        )
        instructor_options = [
            instructor
            for instructor in instructors
            if has_school_permission(instructor, "canTeachLessons")
            and (not category or category in instructor.categories)
        ]

        vehicles = (
            SchoolVehicle.objects.filter(
                school=membership.school,
                is_active=True,
                status=SchoolVehicleStatus.ACTIVE,
            )
            .select_related("license_category")
            .order_by("license_category__display_order", "brand", "model")
        )
        if category:
            vehicles = vehicles.filter(license_category__code=category)

        balances = (
            DrivingHourBalance.objects.filter(
                school=membership.school,
                status=DrivingHourBalanceStatus.ACTIVE,
            )
            .select_related("user", "service", "category")
            .prefetch_related("service__categories")
            .order_by("user__last_name", "user__first_name", "user__email")
        )
        if category:
            balances = balances.filter(
                Q(category__code=category)
                | Q(category__isnull=True, service__categories__code=category)
                | Q(category__isnull=True, service__categories__isnull=True)
            ).distinct()

        return Response(
            {
                "students": [
                    {
                        "uuid": str(enrollment.uuid),
                        "name": get_user_display_name(enrollment.user),
                        "email": enrollment.user.email,
                        "category": enrollment.category,
                    }
                    for enrollment in enrollments
                ],
                "instructors": [
                    {
                        "uuid": str(instructor.user.uuid),
                        "name": get_user_display_name(instructor.user),
                        "email": instructor.user.email,
                        "categories": instructor.categories,
                    }
                    for instructor in instructor_options
                ],
                "drivingHourBalances": [
                    {
                        "uuid": str(balance.uuid),
                        "studentName": get_user_display_name(balance.user),
                        "studentEmail": balance.user.email,
                        "serviceName": balance.service.name,
                        "category": balance.category.code if balance.category_id else None,
                        "purchasedUnits": balance.purchased_units,
                        "usedUnits": balance.used_units,
                        "scheduledUnits": balance.available_units
                        - get_bookable_driving_hour_units(balance),
                        "availableUnits": get_bookable_driving_hour_units(balance),
                        "unitLabel": balance.unit_label,
                    }
                    for balance in balances
                    if get_bookable_driving_hour_units(balance) > 0
                ],
                "vehicles": [
                    {
                        "uuid": str(vehicle.uuid),
                        "name": f"{vehicle.brand} {vehicle.model}",
                        "category": vehicle.license_category.code,
                    }
                    for vehicle in vehicles
                ],
            }
        )


class SchoolDrivingLessonListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        queryset = (
            get_driving_lesson_queryset()
            .filter(school=membership.school)
            .order_by("starts_at", "id")
        )
        queryset = apply_school_lesson_filters(queryset, request)

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        lessons = list(queryset[offset : offset + limit])

        serializer = SchoolDrivingLessonListResponseSerializer(
            {
                "items": lessons,
                "totalCount": total_count,
            },
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = resolve_scheduled_lesson_payload(
            membership,
            serializer.validated_data,
        )
        lesson = DrivingLesson.objects.create(**payload)
        update_enrollment_next_lesson(lesson.enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Zaplanowano jazdę",
            (
                f"Twoja jazda w {lesson.school.name} została zaplanowana "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolDrivingLessonDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        lesson = get_object_or_404(
            DrivingLesson.objects.select_for_update(of=("self",)).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "school",
            ),
            school=membership.school,
            uuid=lesson_uuid,
        )
        if lesson.status != DrivingLessonStatus.SCHEDULED:
            raise ValidationError("Można przełożyć tylko zaplanowaną lekcję.")

        serializer = DrivingLessonWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        payload = resolve_scheduled_lesson_payload(
            membership,
            serializer.validated_data,
            lesson=lesson,
        )

        old_enrollment = lesson.enrollment
        lesson.status = DrivingLessonStatus.CANCELLED
        lesson.cancellation_reason = "Lekcja przełożona na inny termin."
        lesson.cancelled_by = request.user
        lesson.cancelled_at = timezone.now()
        lesson.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_by",
                "cancelled_at",
                "updated_at",
            ]
        )

        new_lesson = DrivingLesson.objects.create(
            **payload,
            rescheduled_from=lesson,
        )
        update_enrollment_next_lesson(old_enrollment)
        if new_lesson.enrollment_id and (
            old_enrollment is None or new_lesson.enrollment_id != old_enrollment.id
        ):
            update_enrollment_next_lesson(new_lesson.enrollment)
        create_lesson_notification(
            new_lesson,
            UserNotificationType.LESSON_RESCHEDULED,
            "Zmieniono termin jazdy",
            (
                f"Twoja jazda w {new_lesson.school.name} została przełożona "
                f"na {build_lesson_time_label(new_lesson)}."
            ),
        )

        response_serializer = DrivingLessonSerializer(
            new_lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonCancelView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        lesson = get_object_or_404(
            DrivingLesson.objects.select_for_update(of=("self",)).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "school",
            ),
            school=membership.school,
            uuid=lesson_uuid,
        )
        if lesson.status != DrivingLessonStatus.SCHEDULED:
            raise ValidationError("Można odwołać tylko zaplanowaną lekcję.")

        serializer = DrivingLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson.status = DrivingLessonStatus.CANCELLED
        lesson.cancellation_reason = serializer.validated_data["reason"]
        lesson.cancelled_by = request.user
        lesson.cancelled_at = timezone.now()
        lesson.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_by",
                "cancelled_at",
                "updated_at",
            ]
        )
        update_enrollment_next_lesson(lesson.enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CANCELLED,
            "Odwołano jazdę",
            (
                f"Twoja jazda w {lesson.school.name} zaplanowana "
                f"na {build_lesson_time_label(lesson)} została odwołana. "
                f"Powód: {lesson.cancellation_reason}"
            ),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonCompleteView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        lesson = get_object_or_404(
            DrivingLesson.objects.select_for_update(of=("self",)).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "school",
            ),
            school=membership.school,
            uuid=lesson_uuid,
        )

        if not can_complete_driving_lesson(membership, lesson):
            raise PermissionDenied(
                "Nie masz uprawnień do oznaczenia tej lekcji jako zakończonej."
            )

        if lesson.status == DrivingLessonStatus.CANCELLED:
            raise ValidationError("Odwołanej lekcji nie można oznaczyć jako zakończonej.")
        if lesson.status == DrivingLessonStatus.NO_SHOW:
            raise ValidationError(
                "Nieobecności nie można oznaczyć jako zakończonej."
            )

        serializer = DrivingLessonCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            lesson.complete(
                completed_by=request.user,
                completion_note=serializer.validated_data.get("completionNote", ""),
            )
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages) from exc

        serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)


class SchoolDrivingLessonNoShowView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        lesson = get_object_or_404(
            DrivingLesson.objects.select_for_update(of=("self",)).select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "school",
            ),
            school=membership.school,
            uuid=lesson_uuid,
        )

        if not can_mark_driving_lesson_no_show(membership, lesson):
            raise PermissionDenied("Nie masz uprawnień do oznaczenia nieobecności.")

        if lesson.status != DrivingLessonStatus.SCHEDULED:
            raise ValidationError(
                "Nieobecność można oznaczyć tylko dla zaplanowanej lekcji."
            )

        serializer = DrivingLessonNoShowSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson.mark_no_show(
            marked_by=request.user,
            note=serializer.validated_data.get("note", ""),
        )
        create_lesson_notification(
            lesson,
            UserNotificationType.SYSTEM,
            "Oznaczono nieobecność na jeździe",
            (
                f"Szkoła {lesson.school.name} oznaczyła nieobecność na jeździe "
                f"zaplanowanej na {build_lesson_time_label(lesson)}."
            ),
        )

        serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)
