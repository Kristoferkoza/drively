import csv
from datetime import datetime, time, timedelta

from django.db import transaction
from django.http import HttpResponse
from django.db.models import Avg, Count, F, Min, Prefetch, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.licensing.models import LicenseCategory
from apps.users.models import (
    UserNotification,
    UserNotificationPreferences,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)

from .constants import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS
from .models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseEnrollmentStatus,
    CoursePayment,
    CoursePaymentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolAnnouncement,
    SchoolAnnouncementVisibility,
    SchoolCourseOffer,
    SchoolReview,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from .serializers import (
    AvailabilityWriteSerializer,
    InstructorAvailabilityProfileSerializer,
    CourseDocumentUpdateSerializer,
    CourseEnrollmentCreateSerializer,
    CourseEnrollmentSerializer,
    CourseExamListResponseSerializer,
    CourseExamSerializer,
    CourseExamUpdateSerializer,
    CourseExamWriteSerializer,
    CourseReadinessSerializer,
    CourseReadinessUpdateSerializer,
    MyInstructorAvailabilitySerializer,
    DashboardNavStateSerializer,
    DrivingLessonCancelSerializer,
    DrivingLessonSerializer,
    DrivingLessonWriteSerializer,
    DrivingSchoolSearchResponseSerializer,
    PublicCourseOfferDetailSerializer,
    PublicDrivingSchoolDetailSerializer,
    SchoolAnnouncementSerializer,
    SchoolAnnouncementWriteSerializer,
    SchoolAvailabilitySerializer,
    SchoolCourseDocumentListResponseSerializer,
    SchoolCourseDocumentSerializer,
    SchoolCourseOfferManagementSerializer,
    SchoolCourseOfferWriteSerializer,
    SchoolDashboardSerializer,
    SchoolFinanceOverviewSerializer,
    get_user_display_name,
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
    SchoolStaffJoinRequestCreateSerializer,
    SchoolStaffJoinRequestSerializer,
    SchoolStaffDetailSerializer,
    SchoolStaffListResponseSerializer,
    SchoolStudentDetailSerializer,
    SchoolStudentListResponseSerializer,
    SchoolVehicleSerializer,
    SchoolVehicleWriteSerializer,
    build_date_exceptions,
    build_weekly_availability,
    build_course_readiness_payload,
    get_required_course_document_types,
    sync_required_course_documents,
    empty_weekly_availability,
    UserConnectionsSerializer,
)


def get_user_learning_hidden(user) -> bool:
    preferences, _ = UserNotificationPreferences.objects.get_or_create(user=user)
    return not preferences.show_learning_section


def get_active_staff_memberships(user):
    return (
        SchoolStaffMembership.objects.filter(
            user=user, is_active=True, school__is_active=True
        )
        .select_related("school")
        .order_by("school__name", "school__city")
    )



LESSON_VIEW_PERMISSION_KEYS = (
    "canTeachLessons",
    "canViewLessons",
    "canManageLessons",
)
LESSON_MANAGE_PERMISSION_KEYS = ("canManageLessons",)
STUDENT_VIEW_PERMISSION_KEYS = ("canViewStudents", "canManageStudents")
STUDENT_MANAGE_PERMISSION_KEYS = ("canManageStudents",)
DOCUMENT_VIEW_PERMISSION_KEYS = (
    "canViewDocuments",
    "canManageDocuments",
    "canViewStudents",
    "canManageStudents",
)
DOCUMENT_MANAGE_PERMISSION_KEYS = ("canManageDocuments", "canManageStudents")
EXAM_VIEW_PERMISSION_KEYS = ("canViewExams", "canManageExams", "canViewStudents", "canManageStudents")
EXAM_MANAGE_PERMISSION_KEYS = ("canManageExams", "canManageStudents")
STAFF_VIEW_PERMISSION_KEYS = (
    "canViewStaff",
    "canManageStaff",
    "canManageStaffPermissions",
)
STAFF_MANAGE_PERMISSION_KEYS = ("canManageStaff", "canManageStaffPermissions")
VEHICLE_VIEW_PERMISSION_KEYS = ("canViewVehicles", "canManageVehicles")
VEHICLE_MANAGE_PERMISSION_KEYS = ("canManageVehicles",)
PRICING_VIEW_PERMISSION_KEYS = (
    "canViewPricing",
    "canManagePricing",
    "canManageCourseCatalog",
)
PRICING_MANAGE_PERMISSION_KEYS = ("canManagePricing", "canManageCourseCatalog")
REVIEW_VIEW_PERMISSION_KEYS = ("canViewReviews", "canManageReviews")
REPORT_VIEW_PERMISSION_KEYS = ("canViewReports", "canExportReports")
FINANCE_VIEW_PERMISSION_KEYS = ("canViewFinances", "canManageFinances")
SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS = (
    "canViewSchoolSettings",
    "canEditSchoolSettings",
)
AVAILABILITY_VIEW_PERMISSION_KEYS = (
    "canTeachLessons",
    "canManageAvailability",
    "canViewSchoolSettings",
    "canEditSchoolSettings",
)
INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS = (
    "canTeachLessons",
    "canManageAvailability",
)
SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS = (
    "canManageAvailability",
    "canEditSchoolSettings",
)


def has_any_work_permission(permissions, permission_keys):
    permissions = permissions or {}
    return any(permissions.get(permission_key) for permission_key in permission_keys)


def get_staff_membership_with_permissions(
    user,
    school_uuid,
    permission_keys,
    error_message,
):
    membership = get_object_or_404(
        get_active_staff_memberships(user),
        school__uuid=school_uuid,
    )

    if not has_any_work_permission(membership.permissions, permission_keys):
        raise PermissionDenied(error_message)

    return membership


def get_staff_list_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        STAFF_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania listy pracowników.",
    )


def get_staff_join_request_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        STAFF_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania zgłoszeniami pracowników.",
    )


def get_school_announcement_membership(user, school_uuid):
    return get_object_or_404(
        get_active_staff_memberships(user),
        school__uuid=school_uuid,
    )


def get_school_announcement_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        ("canManageAnnouncements",),
        "Nie masz uprawnień do zarządzania ogłoszeniami tej szkoły.",
    )


def get_school_vehicle_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        VEHICLE_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania pojazdów tej szkoły.",
    )


def get_school_vehicle_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        VEHICLE_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania pojazdami tej szkoły.",
    )


def get_school_pricing_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        PRICING_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania cennika tej szkoły.",
    )


def get_school_pricing_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        PRICING_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania cennikiem tej szkoły.",
    )


def get_school_finance_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        FINANCE_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania finansów tej szkoły.",
    )


def get_school_student_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        STUDENT_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania kursantów tej szkoły.",
    )




def get_school_student_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        STUDENT_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania kursantami tej szkoły.",
    )


def get_school_document_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        DOCUMENT_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania dokumentów kursantów tej szkoły.",
    )


def get_school_document_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        DOCUMENT_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania dokumentami kursantów tej szkoły.",
    )


def get_school_exam_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        EXAM_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania egzaminów kursantów tej szkoły.",
    )


def get_school_exam_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        EXAM_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania egzaminami kursantów tej szkoły.",
    )


def get_school_lesson_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        LESSON_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania lekcji tej szkoły.",
    )


def get_school_lesson_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        LESSON_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do zarządzania lekcjami tej szkoły.",
    )


def get_school_availability_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        AVAILABILITY_VIEW_PERMISSION_KEYS,
        "Nie masz uprawnień do przeglądania dostępności tej szkoły.",
    )


def get_instructor_availability_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do edycji dostępności instruktora.",
    )


def get_school_availability_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS,
        "Nie masz uprawnień do edycji dostępności szkoły.",
    )


def can_complete_driving_lesson(membership, lesson):
    permissions = membership.permissions or {}
    if permissions.get("canManageLessons"):
        return True
    return bool(
        permissions.get("canTeachLessons")
        and lesson.instructor_id
        and lesson.instructor_id == membership.id
    )


def get_driving_lesson_queryset():
    return DrivingLesson.objects.select_related(
        "category",
        "enrollment",
        "enrollment__user",
        "instructor",
        "instructor__user",
        "school",
        "vehicle",
    )


def can_manage_driving_lesson(membership, lesson):
    return bool((membership.permissions or {}).get("canManageLessons"))


def normalize_local_time(value):
    return timezone.localtime(value).time().replace(second=0, microsecond=0)


def is_lesson_within_availability(school, instructor, starts_at, ends_at):
    local_start = timezone.localtime(starts_at)
    local_end = timezone.localtime(ends_at)
    if local_start.date() != local_end.date():
        return False

    start_time = normalize_local_time(starts_at)
    end_time = normalize_local_time(ends_at)
    slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if slots.filter(
        date=local_start.date(),
        is_available=False,
        starts_at__lt=end_time,
        ends_at__gt=start_time,
    ).exists():
        return False

    if slots.filter(
        date=local_start.date(),
        is_available=True,
        starts_at__lte=start_time,
        ends_at__gte=end_time,
    ).exists():
        return True

    return slots.filter(
        weekday=local_start.weekday(),
        date__isnull=True,
        is_available=True,
        starts_at__lte=start_time,
        ends_at__gte=end_time,
    ).exists()


def get_availability_slots(school, instructor):
    return InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    ).order_by("date", "weekday", "starts_at")


def build_instructor_availability_profile(instructor):
    slots = list(get_availability_slots(instructor.school, instructor))
    return {
        "uuid": instructor.user.uuid,
        "name": get_user_display_name(instructor.user),
        "email": instructor.user.email,
        "categories": instructor.categories,
        "weeklyAvailability": build_weekly_availability(slots),
        "dateExceptions": build_date_exceptions(slots),
    }


def build_school_availability_payload(school):
    school_slots = list(get_availability_slots(school, None))
    instructors = (
        SchoolStaffMembership.objects.filter(school=school, is_active=True)
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    return {
        "schoolAvailability": build_weekly_availability(school_slots),
        "schoolDateExceptions": build_date_exceptions(school_slots),
        "instructors": [
            build_instructor_availability_profile(instructor)
            for instructor in instructors
            if (instructor.permissions or {}).get("canTeachLessons")
        ],
    }


def get_instructor_availability_profile(school, instructor_uuid):
    return get_object_or_404(
        SchoolStaffMembership.objects.select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        is_active=True,
    )


def replace_availability_slots(school, instructor, validated_data):
    base_queryset = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if "weeklyAvailability" in validated_data:
        base_queryset.filter(date__isnull=True).delete()
        weekly_slots = []
        for day_key, day_value in validated_data["weeklyAvailability"].items():
            if not day_value["enabled"]:
                continue
            weekday = (
                "MONDAY",
                "TUESDAY",
                "WEDNESDAY",
                "THURSDAY",
                "FRIDAY",
                "SATURDAY",
                "SUNDAY",
            ).index(day_key)
            for availability_range in day_value["ranges"]:
                weekly_slots.append(
                    InstructorAvailabilitySlot(
                        school=school,
                        instructor=instructor,
                        weekday=weekday,
                        starts_at=availability_range["from"],
                        ends_at=availability_range["to"],
                        is_available=True,
                    )
                )
        InstructorAvailabilitySlot.objects.bulk_create(weekly_slots)

    if "dateExceptions" in validated_data:
        base_queryset.filter(date__isnull=False).delete()
        exception_slots = [
            InstructorAvailabilitySlot(
                school=school,
                instructor=instructor,
                date=item["date"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in validated_data["dateExceptions"]
        ]
        InstructorAvailabilitySlot.objects.bulk_create(exception_slots)


def update_enrollment_next_lesson(enrollment):
    next_lesson = (
        enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gt=timezone.now(),
        )
        .order_by("starts_at", "id")
        .first()
    )
    enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
    enrollment.save(update_fields=["next_lesson_at", "updated_at"])


def create_lesson_notification(lesson, notification_type, title, message):
    UserNotification.objects.create(
        user=lesson.enrollment.user,
        type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=f"/moje-kursy/{lesson.enrollment.uuid}",
        action_label="Zobacz kurs",
    )


def build_lesson_time_label(lesson):
    start = timezone.localtime(lesson.starts_at)
    end = timezone.localtime(lesson.ends_at)
    return f"{start:%d.%m.%Y} w godzinach {start:%H:%M}-{end:%H:%M}"


def get_lesson_conflict_errors(
    *,
    school,
    starts_at,
    ends_at,
    enrollment,
    instructor,
    vehicle,
    excluded_lesson=None,
):
    queryset = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at__lt=ends_at,
        ends_at__gt=starts_at,
    )
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)

    errors = []
    if queryset.filter(enrollment=enrollment).exists():
        errors.append("Kursant ma już zaplanowaną lekcję w tym terminie.")
    if instructor and queryset.filter(instructor=instructor).exists():
        errors.append("Instruktor ma już zaplanowaną lekcję w tym terminie.")
    if vehicle and queryset.filter(vehicle=vehicle).exists():
        errors.append("Pojazd jest już zajęty w tym terminie.")
    return errors


def get_schedule_payload_value(data, field_name, lesson, fallback):
    if field_name in data:
        return data[field_name]
    if lesson is not None:
        return fallback(lesson)
    return None


def resolve_scheduled_lesson_payload(membership, data, lesson=None):
    school = membership.school
    enrollment_uuid = get_schedule_payload_value(
        data,
        "enrollmentUuid",
        lesson,
        lambda item: item.enrollment.uuid,
    )
    instructor_uuid = get_schedule_payload_value(
        data,
        "instructorUuid",
        lesson,
        lambda item: item.instructor.user.uuid if item.instructor_id else None,
    )
    vehicle_uuid = get_schedule_payload_value(
        data,
        "vehicleUuid",
        lesson,
        lambda item: item.vehicle.uuid if item.vehicle_id else None,
    )
    category_code = get_schedule_payload_value(
        data,
        "category",
        lesson,
        lambda item: item.category.code,
    )
    starts_at = get_schedule_payload_value(
        data,
        "startsAt",
        lesson,
        lambda item: item.starts_at,
    )
    ends_at = get_schedule_payload_value(
        data,
        "endsAt",
        lesson,
        lambda item: item.ends_at,
    )
    practice_units = get_schedule_payload_value(
        data,
        "practiceUnits",
        lesson,
        lambda item: item.practice_units,
    )

    missing_fields = [
        label
        for label, value in (
            ("enrollmentUuid", enrollment_uuid),
            ("instructorUuid", instructor_uuid),
            ("vehicleUuid", vehicle_uuid),
            ("category", category_code),
            ("startsAt", starts_at),
            ("endsAt", ends_at),
        )
        if value in (None, "")
    ]
    if missing_fields:
        raise ValidationError({"fields": f"Brak wymaganych pól: {', '.join(missing_fields)}."})

    if ends_at <= starts_at:
        raise ValidationError("Godzina zakończenia musi być późniejsza niż rozpoczęcia.")
    if starts_at <= timezone.now():
        raise ValidationError("Lekcję można zaplanować wyłącznie w przyszłości.")

    enrollment = get_object_or_404(
        CourseEnrollment.objects.select_related("user", "school"),
        school=school,
        uuid=enrollment_uuid,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    category = get_object_or_404(LicenseCategory, code=category_code, is_active=True)
    if enrollment.category != category.code:
        raise ValidationError("Kategoria lekcji musi być zgodna z kategorią kursu.")

    instructor = get_object_or_404(
        SchoolStaffMembership.objects.select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        is_active=True,
    )
    if not (instructor.permissions or {}).get("canTeachLessons"):
        raise ValidationError("Wybrany pracownik nie ma uprawnień instruktora.")

    vehicle = get_object_or_404(
        SchoolVehicle.objects.select_related("license_category"),
        school=school,
        uuid=vehicle_uuid,
        is_active=True,
        status=SchoolVehicleStatus.ACTIVE,
    )
    if vehicle.license_category_id != category.id:
        raise ValidationError("Pojazd musi obsługiwać kategorię wybranej lekcji.")

    if not is_lesson_within_availability(school, None, starts_at, ends_at):
        raise ValidationError("Termin lekcji jest poza dostępnością szkoły.")
    if not is_lesson_within_availability(school, instructor, starts_at, ends_at):
        raise ValidationError("Termin lekcji jest poza dostępnością instruktora.")

    conflict_errors = get_lesson_conflict_errors(
        school=school,
        starts_at=starts_at,
        ends_at=ends_at,
        enrollment=enrollment,
        instructor=instructor,
        vehicle=vehicle,
        excluded_lesson=lesson,
    )
    if conflict_errors:
        raise ValidationError({"conflicts": conflict_errors})

    return {
        "enrollment": enrollment,
        "school": school,
        "instructor": instructor,
        "vehicle": vehicle,
        "category": category,
        "starts_at": starts_at,
        "ends_at": ends_at,
        "practice_units": practice_units or 1,
    }


def build_lesson_serializer_context(membership):
    return {
        "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
            membership,
            lesson,
        ),
        "can_manage_lesson": lambda lesson: can_manage_driving_lesson(
            membership,
            lesson,
        ),
    }


def get_user_course_enrollments(user):
    upcoming_lessons = get_driving_lesson_queryset().filter(
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    ).order_by("starts_at", "id")

    return (
        CourseEnrollment.objects.filter(user=user)
        .select_related("school", "payment", "course_offer", "course_offer__category")
        .prefetch_related(
            Prefetch(
                "driving_lessons",
                queryset=upcoming_lessons,
                to_attr="prefetched_upcoming_lessons",
            ),
            Prefetch(
                "exams",
                queryset=get_course_exam_queryset().order_by(
                    "scheduled_at",
                    "created_at",
                    "id",
                ),
                to_attr="prefetched_course_exams",
            ),
        )
        .order_by("status", "-started_at", "-created_at")
    )


def get_school_student_enrollments(school):
    return (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "school", "payment", "course_offer", "course_offer__category")
        .annotate(
            scheduled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.SCHEDULED),
                distinct=True,
            ),
            completed_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.COMPLETED),
                distinct=True,
            ),
            cancelled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.CANCELLED),
                distinct=True,
            ),
        )
    )


def get_student_course_status_filter(value):
    if not value:
        return None
    normalized = value.upper()
    return normalized if normalized in CourseEnrollmentStatus.values else None


def ensure_school_course_documents(school):
    enrollments = (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "course_offer", "course_offer__category")
        .prefetch_related("documents")
    )
    for enrollment in enrollments:
        sync_required_course_documents(enrollment)


def get_school_course_document_queryset(school):
    ensure_school_course_documents(school)
    return (
        CourseDocument.objects.filter(enrollment__school=school)
        .select_related(
            "verified_by",
            "enrollment",
            "enrollment__user",
            "enrollment__school",
            "enrollment__course_offer",
            "enrollment__course_offer__category",
        )
        .order_by("enrollment__user__last_name", "enrollment__user__first_name", "type")
    )


def apply_school_document_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
            | Q(enrollment__course_label__icontains=search)
            | Q(document_number__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(enrollment__category=category)

    document_type = request.query_params.get("type") or request.query_params.get("typ")
    if document_type:
        queryset = queryset.filter(type=document_type)

    document_status = request.query_params.get("status")
    if document_status:
        queryset = queryset.filter(status=document_status)

    return queryset


def get_document_counts(queryset):
    missing_count = queryset.filter(status=CourseDocumentStatus.MISSING).count()
    needs_correction_count = queryset.filter(
        status__in=(
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        )
    ).count()
    accepted_count = queryset.filter(status=CourseDocumentStatus.ACCEPTED).count()
    return missing_count, needs_correction_count, accepted_count


def get_course_exam_queryset():
    return CourseExam.objects.select_related(
        "enrollment",
        "enrollment__user",
        "enrollment__school",
        "school",
        "created_by",
        "updated_by",
    )


def get_school_course_exam_queryset(school):
    return get_course_exam_queryset().filter(school=school)


def apply_school_exam_filters(queryset, request):
    query = (request.query_params.get("search") or "").strip()
    if query:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=query)
            | Q(enrollment__user__last_name__icontains=query)
            | Q(enrollment__user__email__icontains=query)
            | Q(enrollment__course_label__icontains=query)
        )

    category = (request.query_params.get("category") or "").strip()
    if category:
        queryset = queryset.filter(enrollment__category__iexact=category)

    kind = (request.query_params.get("examKind") or "").strip().upper()
    if kind in CourseExamKind.values:
        queryset = queryset.filter(kind=kind)

    status_value = (request.query_params.get("status") or "").strip().upper()
    if status_value in CourseExamStatus.values:
        queryset = queryset.filter(status=status_value)

    exam_type = (request.query_params.get("examType") or "").strip().upper()
    if exam_type in {"THEORY", "PRACTICAL"}:
        queryset = queryset.filter(type=exam_type)

    scheduled_from = parse_date_query_param(request, "scheduledFrom")
    if scheduled_from is not None:
        queryset = queryset.filter(scheduled_at__date__gte=scheduled_from)

    scheduled_to = parse_date_query_param(request, "scheduledTo")
    if scheduled_to is not None:
        queryset = queryset.filter(scheduled_at__date__lte=scheduled_to)

    return queryset


def order_course_exams(queryset, sort_by):
    if sort_by == "date-desc":
        return queryset.order_by(F("scheduled_at").desc(nulls_last=True), "-created_at")
    if sort_by == "student":
        return queryset.order_by(
            "enrollment__user__last_name",
            "enrollment__user__first_name",
            "enrollment__user__email",
            F("scheduled_at").asc(nulls_last=True),
        )
    return queryset.order_by(F("scheduled_at").asc(nulls_last=True), "created_at", "id")


def get_course_exam_counts(queryset):
    now = timezone.now()
    scheduled_count = queryset.filter(status=CourseExamStatus.SCHEDULED).count()
    passed_count = queryset.filter(status=CourseExamStatus.PASSED).count()
    failed_count = queryset.filter(status=CourseExamStatus.FAILED).count()
    upcoming_count = queryset.filter(
        status=CourseExamStatus.SCHEDULED,
        scheduled_at__gte=now,
    ).count()
    return scheduled_count, passed_count, failed_count, upcoming_count


def create_exam_notification(exam, *, created):
    user = exam.enrollment.user
    if exam.status == CourseExamStatus.SCHEDULED:
        if exam.scheduled_at is None:
            message = f"Dodano planowany {exam.get_kind_display().lower()} {exam.get_type_display().lower()}."
        else:
            scheduled_at = timezone.localtime(exam.scheduled_at).strftime("%d.%m.%Y %H:%M")
            message = f"Twój {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jest zaplanowany na {scheduled_at}."
        title = "Egzamin zaplanowany" if created else "Termin egzaminu zaktualizowany"
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif exam.status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}:
        result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
        title = "Wynik egzaminu dostępny"
        message = f"Oznaczono {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jako {result_label}."
        notification_type = UserNotificationType.EXAM_RESULT
        notification_status = UserNotificationStatus.SUCCESS if exam.status == CourseExamStatus.PASSED else UserNotificationStatus.WARNING
        priority = UserNotificationPriority.HIGH if exam.status == CourseExamStatus.FAILED else UserNotificationPriority.MEDIUM
    elif exam.status == CourseExamStatus.CANCELLED:
        title = "Egzamin odwołany"
        message = f"Oznaczono {exam.get_kind_display().lower()} {exam.get_type_display().lower()} jako odwołany."
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    else:
        return

    UserNotification.objects.create(
        user=user,
        type=notification_type,
        title=title,
        message=message,
        status=notification_status,
        priority=priority,
        school_name=exam.school.name,
        action_url=f"/moje-kursy/{exam.enrollment.uuid}",
        action_label="Zobacz kurs",
    )


def apply_school_student_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(user__phone__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(category=category.strip().upper())

    course_status = get_student_course_status_filter(
        request.query_params.get("status") or ""
    )
    if course_status:
        queryset = queryset.filter(status=course_status)

    instructor = request.query_params.get("instructor") or request.query_params.get(
        "instruktor"
    )
    if instructor == "unassigned":
        queryset = queryset.filter(instructor_name="")
    elif instructor == "assigned":
        queryset = queryset.exclude(instructor_name="")

    payment_status = (
        request.query_params.get("paymentStatus")
        or request.query_params.get("platnosc")
        or ""
    ).upper()
    if payment_status == "MISSING":
        queryset = queryset.filter(payment__isnull=True)
    elif payment_status in CoursePaymentStatus.values:
        queryset = queryset.filter(payment__status=payment_status)

    progress = request.query_params.get("progress") or request.query_params.get(
        "postep"
    )
    if progress == "practice_completed":
        queryset = queryset.filter(practice_done__gte=F("practice_required"))
    elif progress == "practice_pending":
        queryset = queryset.filter(practice_done__lt=F("practice_required"))

    return queryset


def order_school_student_enrollments(queryset, sort_by):
    if sort_by == "name-desc":
        return queryset.order_by(
            "-user__last_name",
            "-user__first_name",
            "-user__email",
            "-created_at",
        )
    if sort_by == "newest":
        return queryset.order_by("-created_at")
    if sort_by == "oldest":
        return queryset.order_by("created_at")
    if sort_by == "next-lesson":
        return queryset.order_by("next_lesson_at", "user__last_name", "user__first_name")
    if sort_by == "practice-desc":
        return queryset.order_by("-practice_done", "user__last_name", "user__first_name")
    return queryset.order_by("user__last_name", "user__first_name", "user__email")


def get_school_vehicle_queryset(school):
    return (
        SchoolVehicle.objects.filter(school=school)
        .select_related("license_category")
        .annotate(
            scheduled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.SCHEDULED),
                distinct=True,
            ),
            completed_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.COMPLETED),
                distinct=True,
            ),
        )
        .order_by("license_category__display_order", "brand", "model")
    )


def apply_school_vehicle_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(brand__icontains=search)
            | Q(model__icontains=search)
            | Q(registration_number__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(license_category__code=category.strip().upper())

    vehicle_status = (request.query_params.get("status") or "").strip().upper()
    if vehicle_status in SchoolVehicleStatus.values:
        queryset = queryset.filter(status=vehicle_status)

    return queryset


def active_course_offers():
    return SchoolCourseOffer.objects.filter(
        is_active=True,
        accepts_enrollments=True,
        category__is_active=True,
        school__is_active=True,
    ).select_related("category", "school")


def get_local_day_bounds(day):
    timezone_obj = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), timezone_obj)
    end = start + timedelta(days=1)
    return start, end


def get_lesson_status_filters(request):
    raw_statuses = request.query_params.getlist("status")
    status_aliases = {
        "scheduled": DrivingLessonStatus.SCHEDULED,
        "completed": DrivingLessonStatus.COMPLETED,
        "cancelled": DrivingLessonStatus.CANCELLED,
    }

    statuses = []
    for raw_status in raw_statuses:
        normalized = raw_status.strip()
        if not normalized:
            continue
        normalized_upper = normalized.upper()
        statuses.append(status_aliases.get(normalized.lower(), normalized_upper))

    valid_statuses = set(DrivingLessonStatus.values)
    return [status for status in statuses if status in valid_statuses]


def apply_school_lesson_filters(queryset, request):
    statuses = get_lesson_status_filters(request)
    if statuses:
        queryset = queryset.filter(status__in=statuses)

    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(category__code=category)

    term = request.query_params.get("term") or request.query_params.get("termin")
    today = timezone.localdate()
    if term == "today":
        start, end = get_local_day_bounds(today)
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)
    elif term == "tomorrow":
        start, end = get_local_day_bounds(today + timedelta(days=1))
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)
    elif term == "next_7_days":
        start, _ = get_local_day_bounds(today)
        _, end = get_local_day_bounds(today + timedelta(days=7))
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)

    scope = request.query_params.get("scope")
    if scope == "upcoming":
        queryset = queryset.filter(ends_at__gte=timezone.now())
    elif scope == "past":
        queryset = queryset.filter(
            Q(ends_at__lt=timezone.now())
            | Q(status__in=[
                DrivingLessonStatus.COMPLETED,
                DrivingLessonStatus.CANCELLED,
            ])
        )

    return queryset


STAFF_ROLE_FILTERS = {
    "instructor": Q(position__icontains="instruktor"),
    "office": Q(position__icontains="biuro"),
    "admin": Q(position__icontains="admin"),
    "owner": Q(position__icontains="właściciel") | Q(position__icontains="owner"),
    "manager": Q(position__icontains="manager") | Q(position__icontains="menedżer"),
}


def parse_date_query_param(request, name):
    value = request.query_params.get(name)
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return None


def get_positive_int_query_param(request, name, default):
    try:
        value = int(request.query_params.get(name, default))
    except (TypeError, ValueError):
        return default

    return max(value, 0)


def get_staff_member_status(value):
    if value in {"active", "ACTIVE"}:
        return True
    if value in {"inactive", "blocked", "INACTIVE", "BLOCKED"}:
        return False
    return None


def has_full_staff_access(permissions):
    normalized_permissions = {**EMPTY_WORK_PERMISSIONS, **(permissions or {})}
    return all(bool(value) for value in normalized_permissions.values())


MONTH_LABELS = [
    ("Sty", "Styczeń"),
    ("Lut", "Luty"),
    ("Mar", "Marzec"),
    ("Kwi", "Kwiecień"),
    ("Maj", "Maj"),
    ("Cze", "Czerwiec"),
    ("Lip", "Lipiec"),
    ("Sie", "Sierpień"),
    ("Wrz", "Wrzesień"),
    ("Paź", "Październik"),
    ("Lis", "Listopad"),
    ("Gru", "Grudzień"),
]


def can_view_dashboard_lessons(permissions):
    return has_any_work_permission(permissions, LESSON_VIEW_PERMISSION_KEYS)


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    if permissions.get("canTeachLessons") and not (
        permissions.get("canViewLessons") or permissions.get("canManageLessons")
    ):
        queryset = queryset.filter(instructor=membership)

    return queryset.order_by("starts_at", "id")[:4]


def get_school_dashboard_announcements(school):
    announcements = (
        SchoolAnnouncement.objects.filter(
            school=school,
            visibility__in=[
                SchoolAnnouncementVisibility.STAFF,
                SchoolAnnouncementVisibility.PUBLIC,
            ],
        )
        .select_related("author")
        .order_by("-pinned", "-published_at", "-created_at")[:5]
    )
    return {
        "items": SchoolAnnouncementSerializer(announcements, many=True).data,
    }


def get_school_dashboard_students(school, permissions):
    if not has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS):
        return {
            "activeStudents": 0,
            "newStudentsThisMonth": 0,
            "unassignedActiveStudents": 0,
        }

    today = timezone.localdate()
    month_start = today.replace(day=1)
    active_courses = CourseEnrollment.objects.filter(
        school=school,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    return {
        "activeStudents": active_courses.count(),
        "newStudentsThisMonth": active_courses.filter(
            started_at__gte=month_start,
        ).count(),
        "unassignedActiveStudents": active_courses.filter(
            instructor_name="",
        ).count(),
    }


def get_school_dashboard_staff(school, permissions):
    if not has_any_work_permission(permissions, STAFF_VIEW_PERMISSION_KEYS):
        return {
            "totalCount": 0,
            "presentCount": 0,
            "absentCount": 0,
            "pendingCount": 0,
        }

    memberships = SchoolStaffMembership.objects.filter(school=school)
    can_manage_staff = has_any_work_permission(
        permissions,
        STAFF_MANAGE_PERMISSION_KEYS,
    )
    return {
        "totalCount": memberships.count(),
        "presentCount": memberships.filter(is_active=True).count(),
        "absentCount": memberships.filter(is_active=False).count(),
        "pendingCount": (
            SchoolStaffJoinRequest.objects.filter(
                school=school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        ),
    }


def get_school_dashboard_vehicles(school, permissions):
    if not has_any_work_permission(permissions, VEHICLE_VIEW_PERMISSION_KEYS):
        return {
            "allCount": 0,
            "availableCount": 0,
            "inServiceCount": 0,
            "retiredCount": 0,
        }

    vehicles = SchoolVehicle.objects.filter(school=school)
    return {
        "allCount": vehicles.count(),
        "availableCount": vehicles.filter(status=SchoolVehicleStatus.ACTIVE).count(),
        "inServiceCount": vehicles.filter(status=SchoolVehicleStatus.SERVICE).count(),
        "retiredCount": vehicles.filter(status=SchoolVehicleStatus.RETIRED).count(),
    }


def get_school_dashboard_finances(school, permissions):
    if not has_any_work_permission(permissions, FINANCE_VIEW_PERMISSION_KEYS):
        return [
            {"month": month, "fullMonth": full_month, "revenue": 0}
            for month, full_month in MONTH_LABELS
        ]

    year = timezone.localdate().year
    rows = (
        CoursePayment.objects.filter(
            Q(enrollment__school=school) | Q(course_offer__school=school),
            status=CoursePaymentStatus.SUCCEEDED,
            paid_at__year=year,
        )
        .values("paid_at__month")
        .annotate(revenue=Sum("amount"))
    )
    revenue_by_month = {
        item["paid_at__month"]: item["revenue"] or 0
        for item in rows
    }
    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]


def get_school_dashboard_reviews(school, permissions):
    if not has_any_work_permission(permissions, REVIEW_VIEW_PERMISSION_KEYS):
        return {"averageRating": 0, "reviewCount": 0, "latestReviews": []}

    reviews = SchoolReview.objects.filter(school=school, is_public=True).order_by(
        "-date",
        "-id",
    )
    aggregate = reviews.aggregate(average=Avg("rating"))
    return {
        "averageRating": float(aggregate["average"] or school.rating or 0),
        "reviewCount": reviews.count() or school.review_count,
        "latestReviews": [
            {
                "uuid": str(review.uuid),
                "authorName": review.author_name,
                "rating": review.rating,
                "date": review.date.isoformat(),
                "preview": review.comment[:160],
            }
            for review in reviews[:3]
        ],
    }


def build_school_dashboard_payload(membership):
    school = membership.school
    permissions = membership.permissions or {}
    return {
        "upcomingLessons": list(get_school_dashboard_lessons(membership)),
        "announcements": get_school_dashboard_announcements(school),
        "students": get_school_dashboard_students(school, permissions),
        "staff": get_school_dashboard_staff(school, permissions),
        "vehicles": get_school_dashboard_vehicles(school, permissions),
        "finances": get_school_dashboard_finances(school, permissions),
        "reviews": get_school_dashboard_reviews(school, permissions),
        "myAvailability": build_weekly_availability(
            list(get_availability_slots(school, membership))
        ) if (permissions.get("canTeachLessons")) else empty_weekly_availability(),
        "schoolAvailability": build_weekly_availability(
            list(get_availability_slots(school, None))
        ),
    }


FINANCE_PAYMENT_STATUS_MISSING = "MISSING"
FINANCE_PAYMENT_STATUSES = (
    CoursePaymentStatus.SUCCEEDED,
    CoursePaymentStatus.FAILED,
    FINANCE_PAYMENT_STATUS_MISSING,
)
FINANCE_CSV_COLUMNS = (
    "Kursant",
    "Email",
    "Kategoria",
    "Kurs",
    "Status",
    "Kwota",
    "Zaleglosc",
    "Data platnosci",
    "Data rozpoczecia",
)


def get_school_finance_enrollments(school):
    return (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "payment", "course_offer", "course_offer__category")
        .order_by("-started_at", "user__last_name", "user__first_name")
    )


def parse_finance_date_param(request, key):
    value = (request.query_params.get(key) or "").strip()
    if not value:
        return None

    try:
        return datetime.fromisoformat(value).date()
    except ValueError as exc:
        raise ValidationError({key: "Data musi mieć format YYYY-MM-DD."}) from exc


def apply_school_finance_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(course_label__icontains=search)
        )

    category = (
        request.query_params.get("category")
        or request.query_params.get("kategoria")
        or ""
    ).strip()
    if category:
        queryset = queryset.filter(category=category)

    payment_status = (
        request.query_params.get("status")
        or request.query_params.get("platnosc")
        or ""
    ).strip()
    if payment_status:
        if payment_status not in FINANCE_PAYMENT_STATUSES:
            raise ValidationError({"status": "Nieprawidłowy status płatności."})
        if payment_status == FINANCE_PAYMENT_STATUS_MISSING:
            queryset = queryset.filter(payment__isnull=True)
        else:
            queryset = queryset.filter(payment__status=payment_status)

    date_from = parse_finance_date_param(request, "dateFrom")
    if date_from is None:
        date_from = parse_finance_date_param(request, "od")
    if date_from is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__gte=date_from)
            | Q(payment__paid_at__isnull=True, started_at__gte=date_from)
        )

    date_to = parse_finance_date_param(request, "dateTo")
    if date_to is None:
        date_to = parse_finance_date_param(request, "do")
    if date_to is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__lte=date_to)
            | Q(payment__paid_at__isnull=True, started_at__lte=date_to)
        )

    return queryset


def get_finance_payment_status(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return FINANCE_PAYMENT_STATUS_MISSING
    return payment.status


def get_finance_payment_amount(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return enrollment.total_price
    return payment.amount


def get_finance_outstanding_amount(enrollment):
    status_value = get_finance_payment_status(enrollment)
    if status_value == CoursePaymentStatus.SUCCEEDED:
        return 0
    return get_finance_payment_amount(enrollment)


def get_enrollment_category_name(enrollment):
    category = getattr(getattr(enrollment, "course_offer", None), "category", None)
    if category is not None:
        return category.name
    return f"Kategoria {enrollment.category}"


def build_finance_payment_row(enrollment):
    payment = getattr(enrollment, "payment", None)
    status_value = get_finance_payment_status(enrollment)
    amount = get_finance_payment_amount(enrollment)
    return {
        "uuid": enrollment.uuid,
        "enrollmentUuid": enrollment.uuid,
        "paymentUuid": payment.uuid if payment else None,
        "studentName": get_user_display_name(enrollment.user),
        "studentEmail": enrollment.user.email,
        "courseLabel": enrollment.course_label or f"Kurs kategorii {enrollment.category}",
        "category": enrollment.category,
        "categoryName": get_enrollment_category_name(enrollment),
        "status": status_value,
        "amount": amount,
        "outstandingAmount": 0
        if status_value == CoursePaymentStatus.SUCCEEDED
        else amount,
        "totalPrice": enrollment.total_price,
        "paidAt": payment.paid_at if payment else None,
        "startedAt": enrollment.started_at,
    }


def build_finance_payment_rows(enrollments):
    return [build_finance_payment_row(enrollment) for enrollment in enrollments]


def build_finance_monthly_revenue(rows):
    current_year = timezone.localdate().year
    revenue_by_month = {month: 0 for month in range(1, 13)}

    for row in rows:
        paid_at = row["paidAt"]
        if row["status"] != CoursePaymentStatus.SUCCEEDED or paid_at is None:
            continue
        paid_at = timezone.localtime(paid_at)
        if paid_at.year != current_year:
            continue
        revenue_by_month[paid_at.month] += row["amount"]

    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]


def build_finance_category_totals(rows):
    totals = {}
    for row in rows:
        key = row["category"]
        if key not in totals:
            totals[key] = {
                "category": row["category"],
                "categoryName": row["categoryName"],
                "revenue": 0,
                "outstandingAmount": 0,
                "paymentsCount": 0,
            }

        totals[key]["paymentsCount"] += 1
        totals[key]["outstandingAmount"] += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            totals[key]["revenue"] += row["amount"]

    return sorted(totals.values(), key=lambda item: item["category"])


def build_finance_summary(rows):
    current_month = timezone.localdate().month
    current_year = timezone.localdate().year
    total_revenue = 0
    monthly_revenue = 0
    paid_count = 0
    overdue_count = 0
    outstanding_amount = 0

    for row in rows:
        outstanding_amount += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            paid_count += 1
            total_revenue += row["amount"]
            paid_at = row["paidAt"]
            if paid_at is not None:
                local_paid_at = timezone.localtime(paid_at)
                if local_paid_at.year == current_year and local_paid_at.month == current_month:
                    monthly_revenue += row["amount"]
        else:
            overdue_count += 1

    return {
        "monthlyRevenue": monthly_revenue,
        "totalRevenue": total_revenue,
        "outstandingAmount": outstanding_amount,
        "paidCount": paid_count,
        "overdueCount": overdue_count,
    }


def build_school_finance_overview_payload(school, request):
    enrollments = list(
        apply_school_finance_filters(
            get_school_finance_enrollments(school),
            request,
        )
    )
    rows = build_finance_payment_rows(enrollments)
    return {
        "summary": build_finance_summary(rows),
        "monthlyRevenue": build_finance_monthly_revenue(rows),
        "categoryTotals": build_finance_category_totals(rows),
        "payments": rows,
    }


def finance_csv_status_label(status_value):
    if status_value == CoursePaymentStatus.SUCCEEDED:
        return "Opłacona"
    if status_value == CoursePaymentStatus.FAILED:
        return "Odrzucona"
    return "Brak płatności"


def build_school_finance_csv_response(school, request):
    payload = build_school_finance_overview_payload(school, request)
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = (
        f'attachment; filename="{school.uuid}-finanse.csv"'
    )
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(FINANCE_CSV_COLUMNS)
    for row in payload["payments"]:
        paid_at = row["paidAt"]
        writer.writerow(
            [
                row["studentName"],
                row["studentEmail"],
                row["category"],
                row["courseLabel"],
                finance_csv_status_label(row["status"]),
                row["amount"],
                row["outstandingAmount"],
                timezone.localtime(paid_at).date().isoformat()
                if paid_at is not None
                else "",
                row["startedAt"].isoformat(),
            ]
        )
    return response


class SchoolFinanceOverviewView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        serializer = SchoolFinanceOverviewSerializer(
            build_school_finance_overview_payload(membership.school, request)
        )
        return Response(serializer.data)


class SchoolFinanceExportView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        return build_school_finance_csv_response(membership.school, request)


class SchoolVehicleListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        queryset = apply_school_vehicle_filters(
            get_school_vehicle_queryset(membership.school),
            request,
        )
        serializer = SchoolVehicleSerializer(queryset, many=True)
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        serializer = SchoolVehicleWriteSerializer(
            data=request.data,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        vehicle = serializer.save(school=membership.school)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolVehicleDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        vehicle = get_object_or_404(
            get_school_vehicle_queryset(membership.school),
            uuid=vehicle_uuid,
        )
        return Response(SchoolVehicleSerializer(vehicle).data)

    @transaction.atomic
    def patch(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            SchoolVehicle.objects.select_for_update().select_related(
                "license_category"
            ),
            school=membership.school,
            uuid=vehicle_uuid,
        )
        serializer = SchoolVehicleWriteSerializer(
            data=request.data,
            context={"school": membership.school, "instance": vehicle},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(school=membership.school, instance=vehicle)
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)


class SchoolVehicleDeactivateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, vehicle_uuid):
        membership = get_school_vehicle_management_membership(
            request.user,
            school_uuid,
        )
        vehicle = get_object_or_404(
            SchoolVehicle.objects.select_for_update(),
            school=membership.school,
            uuid=vehicle_uuid,
        )
        vehicle.status = SchoolVehicleStatus.RETIRED
        vehicle.is_active = False
        vehicle.save(update_fields=["status", "is_active"])
        response_serializer = SchoolVehicleSerializer(
            get_school_vehicle_queryset(membership.school).get(pk=vehicle.pk)
        )
        return Response(response_serializer.data)


class SchoolAvailabilityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_availability_membership(request.user, school_uuid)
        serializer = SchoolAvailabilitySerializer(
            build_school_availability_payload(membership.school)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(membership.school, None, serializer.validated_data)
        response_serializer = SchoolAvailabilitySerializer(
            build_school_availability_payload(membership.school)
        )
        return Response(response_serializer.data)


class MyInstructorAvailabilityView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = MyInstructorAvailabilitySerializer(
            build_instructor_availability_profile(membership)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid):
        membership = get_instructor_availability_management_membership(
            request.user,
            school_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(
            membership.school,
            membership,
            serializer.validated_data,
        )
        response_serializer = MyInstructorAvailabilitySerializer(
            build_instructor_availability_profile(membership)
        )
        return Response(response_serializer.data)


class InstructorAvailabilityDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_membership(request.user, school_uuid)
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        serializer = InstructorAvailabilityProfileSerializer(
            build_instructor_availability_profile(instructor)
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid, instructor_uuid):
        membership = get_school_availability_management_membership(
            request.user,
            school_uuid,
        )
        instructor = get_instructor_availability_profile(
            membership.school,
            instructor_uuid,
        )
        serializer = AvailabilityWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        replace_availability_slots(
            membership.school,
            instructor,
            serializer.validated_data,
        )
        response_serializer = InstructorAvailabilityProfileSerializer(
            build_instructor_availability_profile(instructor)
        )
        return Response(response_serializer.data)


class DashboardNavStateView(APIView):
    def get(self, request):
        schools = list(get_active_staff_memberships(request.user))
        has_enrollments = CourseEnrollment.objects.filter(
            user=request.user,
            status__in=[
                CourseEnrollmentStatus.ACTIVE,
                CourseEnrollmentStatus.SUSPENDED,
            ],
        ).exists()

        serializer = DashboardNavStateSerializer(
            {
                "hideLearningSection": get_user_learning_hidden(request.user),
                "unreadNotificationsCount": UserNotification.objects.filter(
                    user=request.user,
                    read_at__isnull=True,
                ).count(),
                "schools": schools,
                "hasEnrollments": has_enrollments,
            }
        )
        return Response(serializer.data)


class SchoolMembershipListView(generics.ListAPIView):
    serializer_class = SchoolMembershipSerializer

    def get_queryset(self):
        return get_active_staff_memberships(self.request.user)


class SchoolMembershipDetailView(generics.RetrieveAPIView):
    serializer_class = SchoolMembershipDetailSerializer
    lookup_url_kwarg = "school_uuid"

    def get_object(self):
        return get_object_or_404(
            get_active_staff_memberships(self.request.user),
            school__uuid=self.kwargs[self.lookup_url_kwarg],
        )


class SchoolDashboardView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_object_or_404(
            get_active_staff_memberships(request.user),
            school__uuid=school_uuid,
        )
        serializer = SchoolDashboardSerializer(
            build_school_dashboard_payload(membership),
            context={
                "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
                    membership,
                    lesson,
                ),
            },
        )
        return Response(serializer.data)


class SchoolAnnouncementListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_announcement_membership(request.user, school_uuid)
        announcements = (
            SchoolAnnouncement.objects.filter(
                school=membership.school,
                visibility__in=[
                    SchoolAnnouncementVisibility.STAFF,
                    SchoolAnnouncementVisibility.PUBLIC,
                ],
            )
            .select_related("author")
            .order_by("-pinned", "-published_at", "-created_at")
        )
        serializer = SchoolAnnouncementSerializer(announcements, many=True)
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        serializer = SchoolAnnouncementWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save(
            school=membership.school,
            author=request.user,
        )
        return Response(
            SchoolAnnouncementSerializer(announcement).data,
            status=status.HTTP_201_CREATED,
        )


class SchoolAnnouncementDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, request, school_uuid, announcement_uuid, *, for_update=False):
        membership = get_school_announcement_membership(request.user, school_uuid)
        queryset = SchoolAnnouncement.objects.filter(
            school=membership.school,
            uuid=announcement_uuid,
        )
        if for_update:
            queryset = queryset.select_for_update()
        else:
            queryset = queryset.select_related("author")
        return membership, get_object_or_404(queryset)

    def patch(self, request, school_uuid, announcement_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        announcement = get_object_or_404(
            SchoolAnnouncement.objects.filter(school=membership.school),
            uuid=announcement_uuid,
        )
        serializer = SchoolAnnouncementWriteSerializer(
            announcement,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        announcement = serializer.save(edited_at=timezone.now())
        return Response(SchoolAnnouncementSerializer(announcement).data)

    def delete(self, request, school_uuid, announcement_uuid):
        membership = get_school_announcement_management_membership(
            request.user,
            school_uuid,
        )
        announcement = get_object_or_404(
            SchoolAnnouncement.objects.filter(school=membership.school),
            uuid=announcement_uuid,
        )
        announcement.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SchoolCourseOfferListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_queryset(self, school):
        return (
            SchoolCourseOffer.objects.filter(school=school)
            .select_related("category")
            .prefetch_related("extras")
            .order_by("category__display_order", "category__code", "base_price")
        )

    def get(self, request, school_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        serializer = SchoolCourseOfferManagementSerializer(
            self.get_queryset(membership.school),
            many=True,
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        serializer = SchoolCourseOfferWriteSerializer(
            data=request.data,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        offer = serializer.save()
        response_serializer = SchoolCourseOfferManagementSerializer(
            SchoolCourseOffer.objects.select_related("category").prefetch_related("extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolCourseOfferDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get_object(self, school, offer_uuid):
        return get_object_or_404(
            SchoolCourseOffer.objects.filter(school=school)
            .select_related("category")
            .prefetch_related("extras"),
            uuid=offer_uuid,
        )

    def get(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_membership(request.user, school_uuid)
        offer = self.get_object(membership.school, offer_uuid)
        return Response(SchoolCourseOfferManagementSerializer(offer).data)

    @transaction.atomic
    def patch(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = self.get_object(membership.school, offer_uuid)
        serializer = SchoolCourseOfferWriteSerializer(
            offer,
            data=request.data,
            partial=True,
            context={"school": membership.school},
        )
        serializer.is_valid(raise_exception=True)
        offer = serializer.save()
        response_serializer = SchoolCourseOfferManagementSerializer(
            SchoolCourseOffer.objects.select_related("category").prefetch_related("extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data)

    @transaction.atomic
    def delete(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            SchoolCourseOffer.objects.select_for_update().filter(school=membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        return Response(status=status.HTTP_204_NO_CONTENT)


class SchoolCourseOfferDeactivateView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, offer_uuid):
        membership = get_school_pricing_management_membership(request.user, school_uuid)
        offer = get_object_or_404(
            SchoolCourseOffer.objects.select_for_update().filter(school=membership.school),
            uuid=offer_uuid,
        )
        offer.is_active = False
        offer.accepts_enrollments = False
        offer.save(update_fields=("is_active", "accepts_enrollments", "updated_at"))
        response_serializer = SchoolCourseOfferManagementSerializer(
            SchoolCourseOffer.objects.select_related("category").prefetch_related("extras").get(
                pk=offer.pk
            )
        )
        return Response(response_serializer.data)


class SchoolStudentListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        queryset = get_school_student_enrollments(membership.school)
        queryset = apply_school_student_filters(queryset, request)
        queryset = order_school_student_enrollments(
            queryset,
            request.query_params.get("sortBy")
            or request.query_params.get("sortowanie")
            or "name-asc",
        )

        total_count = queryset.count()
        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 10)
        items = list(queryset[offset : offset + limit])

        serializer = SchoolStudentListResponseSerializer(
            {"items": items, "totalCount": total_count}
        )
        return Response(serializer.data)


class SchoolStudentDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        recent_lessons = get_driving_lesson_queryset().order_by("-starts_at", "-id")
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related(
                Prefetch(
                    "driving_lessons",
                    queryset=recent_lessons,
                    to_attr="prefetched_recent_lessons",
                ),
                Prefetch(
                    "documents",
                    queryset=CourseDocument.objects.select_related("verified_by").order_by("type", "id"),
                    to_attr="prefetched_course_documents",
                ),
                Prefetch(
                    "exams",
                    queryset=get_course_exam_queryset().order_by(
                        "scheduled_at",
                        "created_at",
                        "id",
                    ),
                    to_attr="prefetched_course_exams",
                ),
            ),
            uuid=enrollment_uuid,
        )
        serializer = SchoolStudentDetailSerializer(enrollment)
        return Response(serializer.data)


class SchoolCourseExamListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_exam_membership(request.user, school_uuid)
        base_queryset = get_school_course_exam_queryset(membership.school)
        queryset = apply_school_exam_filters(base_queryset, request)
        scheduled_count, passed_count, failed_count, upcoming_count = get_course_exam_counts(queryset)
        queryset = order_course_exams(queryset, request.query_params.get("sortBy"))

        total_count = queryset.count()
        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 20)
        items = list(queryset[offset : offset + limit])

        serializer = CourseExamListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "scheduledCount": scheduled_count,
                "passedCount": passed_count,
                "failedCount": failed_count,
                "upcomingCount": upcoming_count,
            }
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        serializer = CourseExamWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(user=request.user, school=membership.school)
        create_exam_notification(exam, created=True)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolCourseExamDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, exam_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        exam = get_object_or_404(
            get_school_course_exam_queryset(membership.school).select_for_update(),
            uuid=exam_uuid,
        )
        old_status = exam.status
        old_scheduled_at = exam.scheduled_at
        serializer = CourseExamUpdateSerializer(
            data=request.data,
            context={"instance": exam},
        )
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(user=request.user, school=membership.school, instance=exam)
        if exam.status != old_status or exam.scheduled_at != old_scheduled_at:
            create_exam_notification(exam, created=False)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data)


class MyCourseExamListCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        exams = get_course_exam_queryset().filter(enrollment=enrollment).order_by(
            F("scheduled_at").asc(nulls_last=True),
            "created_at",
            "id",
        )
        serializer = CourseExamSerializer(exams, many=True)
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, course_uuid):
        enrollment = get_object_or_404(
            CourseEnrollment.objects.select_for_update().filter(user=request.user),
            uuid=course_uuid,
        )
        payload = {**request.data}
        payload.setdefault("examKind", CourseExamKind.STATE)
        serializer = CourseExamWriteSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(
            user=request.user,
            enrollment=enrollment,
            allow_internal=False,
        )
        create_exam_notification(exam, created=True)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class MyCourseExamDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, course_uuid, exam_uuid):
        enrollment = get_object_or_404(
            CourseEnrollment.objects.select_for_update().filter(user=request.user),
            uuid=course_uuid,
        )
        exam = get_object_or_404(
            get_course_exam_queryset().select_for_update().filter(
                enrollment=enrollment,
                kind=CourseExamKind.STATE,
            ),
            uuid=exam_uuid,
        )
        old_status = exam.status
        old_scheduled_at = exam.scheduled_at
        payload = {**request.data}
        payload.setdefault("examKind", CourseExamKind.STATE)
        serializer = CourseExamUpdateSerializer(
            data=payload,
            context={"instance": exam},
        )
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(
            user=request.user,
            enrollment=enrollment,
            instance=exam,
            allow_internal=False,
        )
        if exam.status != old_status or exam.scheduled_at != old_scheduled_at:
            create_exam_notification(exam, created=False)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data)


class SchoolCourseDocumentListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        base_queryset = get_school_course_document_queryset(membership.school)
        queryset = apply_school_document_filters(base_queryset, request)
        missing_count, needs_correction_count, accepted_count = get_document_counts(queryset)

        total_count = queryset.count()
        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 20)
        items = list(queryset[offset : offset + limit])
        required_types_by_enrollment = {
            document.enrollment_id: get_required_course_document_types(document.enrollment)
            for document in items
        }
        serializer = SchoolCourseDocumentListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "missingCount": missing_count,
                "needsCorrectionCount": needs_correction_count,
                "acceptedCount": accepted_count,
            },
            context={"required_types_by_enrollment": required_types_by_enrollment},
        )
        return Response(serializer.data)


class SchoolCourseDocumentDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def patch(self, request, school_uuid, document_uuid):
        membership = get_school_document_management_membership(request.user, school_uuid)
        document = get_object_or_404(
            CourseDocument.objects.select_for_update().select_related(
                "enrollment",
                "enrollment__user",
                "enrollment__course_offer",
                "enrollment__course_offer__category",
                "verified_by",
            ),
            enrollment__school=membership.school,
            uuid=document_uuid,
        )
        serializer = CourseDocumentUpdateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        document = serializer.update(document, serializer.validated_data)
        response_serializer = SchoolCourseDocumentSerializer(document)
        return Response(response_serializer.data)


class SchoolStaffListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        staff_memberships = (
            SchoolStaffMembership.objects.filter(school=membership.school)
            .select_related("user", "school")
            .order_by("user__last_name", "user__first_name", "user__email")
        )

        search = (
            request.query_params.get("search")
            or request.query_params.get("szukaj")
            or ""
        ).strip()
        if search:
            staff_memberships = staff_memberships.filter(
                Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(user__email__icontains=search)
            )

        role = request.query_params.get("role") or request.query_params.get("rola")
        role_filter = STAFF_ROLE_FILTERS.get(role or "")
        if role_filter is not None:
            staff_memberships = staff_memberships.filter(role_filter)

        staff_status = get_staff_member_status(
            request.query_params.get("status") or ""
        )
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(is_active=staff_status)

        access = request.query_params.get("access") or request.query_params.get("dostep")
        if access in {"full", "limited"}:
            memberships = list(staff_memberships)
            memberships = [
                item
                for item in memberships
                if has_full_staff_access(item.permissions or {}) == (access == "full")
            ]
            total_count = len(memberships)
            sort_by = request.query_params.get("sortBy") or request.query_params.get(
                "sortowanie"
            )
            if sort_by == "name-desc":
                memberships.reverse()
            elif sort_by == "newest":
                memberships.sort(key=lambda item: item.created_at, reverse=True)
            elif sort_by == "role":
                memberships.sort(key=lambda item: item.position.lower())

            offset = get_positive_int_query_param(request, "offset", 0)
            limit = get_positive_int_query_param(request, "limit", 10)
            items = memberships[offset : offset + limit]
        else:
            sort_by = request.query_params.get("sortBy") or request.query_params.get(
                "sortowanie"
            )
            if sort_by == "name-desc":
                staff_memberships = staff_memberships.order_by(
                    "-user__last_name",
                    "-user__first_name",
                    "-user__email",
                )
            elif sort_by == "newest":
                staff_memberships = staff_memberships.order_by("-created_at")
            elif sort_by == "role":
                staff_memberships = staff_memberships.order_by(
                    "position",
                    "user__last_name",
                    "user__first_name",
                    "user__email",
                )

            total_count = staff_memberships.count()
            offset = get_positive_int_query_param(request, "offset", 0)
            limit = get_positive_int_query_param(request, "limit", 10)
            items = list(staff_memberships[offset : offset + limit])

        permissions = membership.permissions or {}
        can_manage_staff = has_any_work_permission(
            permissions,
            STAFF_MANAGE_PERMISSION_KEYS,
        )
        pending_requests_count = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        )

        serializer = SchoolStaffListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "pendingRequestsCount": pending_requests_count,
            }
        )
        return Response(serializer.data)


class SchoolStaffDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, staff_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        now = timezone.now()
        staff_member = get_object_or_404(
            SchoolStaffMembership.objects.select_related("user", "school").prefetch_related(
                Prefetch(
                    "availability_slots",
                    queryset=InstructorAvailabilitySlot.objects.order_by(
                        "date",
                        "weekday",
                        "starts_at",
                    ),
                    to_attr="prefetched_availability_slots",
                ),
                Prefetch(
                    "driving_lessons",
                    queryset=get_driving_lesson_queryset()
                    .filter(status=DrivingLessonStatus.SCHEDULED, starts_at__gte=now)
                    .order_by("starts_at", "id"),
                    to_attr="prefetched_upcoming_staff_lessons",
                ),
                Prefetch(
                    "driving_lessons",
                    queryset=get_driving_lesson_queryset()
                    .exclude(status=DrivingLessonStatus.SCHEDULED)
                    .order_by("-starts_at", "-id"),
                    to_attr="prefetched_staff_lesson_history",
                ),
            ).filter(school=membership.school),
            user__uuid=staff_uuid,
        )
        serializer = SchoolStaffDetailSerializer(staff_member)
        return Response(serializer.data)


class SchoolStaffJoinRequestCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = SchoolStaffJoinRequestCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        join_request = serializer.save()
        response_status = (
            status.HTTP_201_CREATED
            if getattr(serializer, "request_created", True)
            else status.HTTP_200_OK
        )
        return Response(
            serializer.to_representation(join_request),
            status=response_status,
        )


class SchoolStaffJoinRequestListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_requests = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            )
            .select_related("user")
            .order_by("-requested_at")
        )
        serializer = SchoolStaffJoinRequestSerializer(join_requests, many=True)
        return Response(serializer.data)


class SchoolStaffJoinRequestApproveView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            SchoolStaffJoinRequest.objects.select_for_update().select_related(
                "school",
                "user",
            ),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        staff_membership, created = SchoolStaffMembership.objects.get_or_create(
            user=join_request.user,
            school=join_request.school,
            defaults={
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "is_active": True,
            },
        )
        fields_to_update = []
        if not staff_membership.is_active:
            staff_membership.is_active = True
            fields_to_update.append("is_active")
        if not staff_membership.permissions:
            staff_membership.permissions = INSTRUCTOR_WORK_PERMISSIONS
            fields_to_update.append("permissions")
        if not created and fields_to_update:
            staff_membership.save(update_fields=fields_to_update)

        join_request.approve(request.user)
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


class SchoolStaffJoinRequestRejectView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            SchoolStaffJoinRequest.objects.select_for_update().select_related("user"),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        join_request.reject(request.user)
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


class UserConnectionsView(APIView):
    def get(self, request):
        enrollments = list(get_user_course_enrollments(request.user))
        affiliations = list(get_active_staff_memberships(request.user))

        serializer = UserConnectionsSerializer(
            {
                "studentCourses": enrollments,
                "instructorAffiliations": affiliations,
            }
        )
        return Response(serializer.data)


class MyCourseEnrollmentListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


class MyCourseEnrollmentDetailView(generics.RetrieveAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = CourseEnrollmentSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)


class MyCourseReadinessView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user).prefetch_related("documents"),
            uuid=course_uuid,
        )
        serializer = CourseReadinessSerializer(
            build_course_readiness_payload(enrollment)
        )
        return Response(serializer.data)


class MyUpcomingDrivingLessonListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DrivingLessonSerializer

    def get_queryset(self):
        limit = get_positive_int_query_param(self.request, "limit", 10)
        return (
            get_driving_lesson_queryset()
            .filter(
                enrollment__user=self.request.user,
                status=DrivingLessonStatus.SCHEDULED,
                ends_at__gte=timezone.now(),
            )
            .order_by("starts_at")[:limit]
        )


class SchoolStudentReadinessView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents"),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessSerializer(
            build_course_readiness_payload(enrollment)
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents"),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(enrollment=enrollment, updated_by=request.user)

        refreshed = get_object_or_404(
            get_school_student_enrollments(membership.school).prefetch_related("documents"),
            uuid=enrollment_uuid,
        )
        response_serializer = CourseReadinessSerializer(
            build_course_readiness_payload(refreshed)
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonOptionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        enrollments = (
            CourseEnrollment.objects.filter(
                school=membership.school,
                status=CourseEnrollmentStatus.ACTIVE,
            )
            .select_related("user")
            .order_by("user__last_name", "user__first_name", "user__email")
        )
        instructors = (
            SchoolStaffMembership.objects.filter(
                school=membership.school,
                is_active=True,
            )
            .select_related("user")
            .order_by("user__last_name", "user__first_name", "user__email")
        )
        vehicles = (
            SchoolVehicle.objects.filter(
                school=membership.school,
                is_active=True,
                status=SchoolVehicleStatus.ACTIVE,
            )
            .select_related("license_category")
            .order_by("license_category__display_order", "brand", "model")
        )

        return Response(
            {
                "students": [
                    {
                        "uuid": enrollment.uuid,
                        "name": get_user_display_name(enrollment.user),
                        "email": enrollment.user.email,
                        "category": enrollment.category,
                    }
                    for enrollment in enrollments
                ],
                "instructors": [
                    {
                        "uuid": instructor.user.uuid,
                        "name": get_user_display_name(instructor.user),
                        "email": instructor.user.email,
                        "categories": instructor.categories,
                    }
                    for instructor in instructors
                    if (instructor.permissions or {}).get("canTeachLessons")
                ],
                "vehicles": [
                    {
                        "uuid": vehicle.uuid,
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

        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 50)
        lessons = list(queryset[offset : offset + limit])

        serializer = DrivingLessonSerializer(
            lessons,
            many=True,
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
            f"Twoja jazda w {lesson.school.name} została zaplanowana na {build_lesson_time_label(lesson)}.",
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
            DrivingLesson.objects.select_for_update().select_related(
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
        if new_lesson.enrollment_id != old_enrollment.id:
            update_enrollment_next_lesson(new_lesson.enrollment)
        create_lesson_notification(
            new_lesson,
            UserNotificationType.LESSON_RESCHEDULED,
            "Zmieniono termin jazdy",
            f"Twoja jazda w {new_lesson.school.name} została przełożona na {build_lesson_time_label(new_lesson)}.",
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
            DrivingLesson.objects.select_for_update().select_related(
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
            f"Twoja jazda w {lesson.school.name} zaplanowana na {build_lesson_time_label(lesson)} została odwołana. Powód: {lesson.cancellation_reason}",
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
            DrivingLesson.objects.select_for_update().select_related(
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

        lesson.complete()
        serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)


class PublicDrivingSchoolSearchView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        category = request.query_params.get("category") or request.query_params.get(
            "kategoria"
        )
        query = (
            request.query_params.get("query")
            or request.query_params.get("q")
            or request.query_params.get("nazwa")
        )
        city = request.query_params.get("city") or request.query_params.get("miasto")
        sort = (
            request.query_params.get("sort")
            or request.query_params.get("sortowanie")
            or "rating"
        )

        offers_queryset = active_course_offers()
        if category:
            offers_queryset = offers_queryset.filter(category__code=category)

        schools = DrivingSchool.objects.filter(
            is_active=True,
            course_offers__in=offers_queryset,
        ).distinct()

        if query:
            schools = schools.filter(
                Q(name__icontains=query)
                | Q(description__icontains=query)
                | Q(city__icontains=query)
                | Q(street__icontains=query)
            )

        if city:
            schools = schools.filter(city__icontains=city)

        schools = schools.prefetch_related(
            Prefetch(
                "course_offers",
                queryset=offers_queryset.order_by(
                    "category__display_order", "base_price"
                ),
                to_attr="prefetched_active_offers",
            )
        )

        if sort == "price":
            schools = schools.annotate(
                min_price=Min("course_offers__base_price")
            ).order_by("min_price", "name")
        elif sort == "pass_rate":
            schools = schools.order_by("-pass_rate", "name")
        else:
            schools = schools.order_by("-rating", "name")

        items = list(schools)
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": items,
                "totalCount": len(items),
            }
        )
        return Response(serializer.data)


class CourseOfferEnrollmentCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        offer = get_object_or_404(active_course_offers(), uuid=course_uuid)
        serializer = CourseEnrollmentCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "offer": offer,
            },
        )
        serializer.is_valid(raise_exception=True)
        enrollment = serializer.save()
        return Response(
            serializer.to_representation(enrollment),
            status=status.HTTP_201_CREATED,
        )


class PublicDrivingSchoolDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return DrivingSchool.objects.filter(is_active=True).prefetch_related(
            "course_offers__category",
            "instructors",
            "vehicles__license_category",
            "reviews__category",
        )


class PublicCourseOfferDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCourseOfferDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return active_course_offers().prefetch_related(
            "extras",
            "school__instructors",
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context
