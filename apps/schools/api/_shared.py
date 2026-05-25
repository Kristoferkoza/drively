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

from ..constants import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS
from ..models import (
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
from ..serializers import (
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

from ..selectors.availability import (
    build_instructor_availability_profile,
    build_school_availability_payload,
    get_availability_slots,
    get_instructor_availability_profile,
)
from ..selectors.common import (
    get_active_staff_memberships,
    get_local_day_bounds,
    get_positive_int_query_param,
    get_user_learning_hidden,
    parse_date_query_param,
)
from ..selectors.documents import (
    apply_school_document_filters,
    get_document_counts,
    get_school_course_document_queryset,
)
from ..selectors.exams import (
    apply_school_exam_filters,
    get_course_exam_counts,
    get_course_exam_queryset,
    get_school_course_exam_queryset,
    order_course_exams,
)
from ..selectors.finances import (
    FINANCE_PAYMENT_STATUS_MISSING,
    FINANCE_PAYMENT_STATUSES,
    apply_school_finance_filters,
    get_school_finance_enrollments,
    parse_finance_date_param,
)
from ..selectors.lessons import (
    apply_school_lesson_filters,
    get_driving_lesson_queryset,
    get_lesson_status_filters,
)
from ..selectors.students import (
    apply_school_student_filters,
    get_school_student_enrollments,
    get_student_course_status_filter,
    get_user_course_enrollments,
    order_school_student_enrollments,
)
from ..selectors.vehicles import (
    apply_school_vehicle_filters,
    get_school_vehicle_queryset,
)
from ..services.availability import (
    is_lesson_within_availability,
    normalize_local_time,
    replace_availability_slots,
)
from ..services.documents import ensure_school_course_documents
from ..services.exams import create_exam_notification
from ..services.lessons import (
    build_lesson_serializer_context,
    build_lesson_time_label,
    can_complete_driving_lesson,
    can_manage_driving_lesson,
    create_lesson_notification,
    get_lesson_conflict_errors,
    get_schedule_payload_value,
    resolve_scheduled_lesson_payload,
    update_enrollment_next_lesson,
)
from ..services.payments import (
    build_finance_category_totals,
    build_finance_monthly_revenue,
    build_finance_payment_row,
    build_finance_payment_rows,
    build_finance_summary,
    build_school_finance_csv_response,
    build_school_finance_overview_payload,
    finance_csv_status_label,
    get_enrollment_category_name,
    get_finance_outstanding_amount,
    get_finance_payment_amount,
    get_finance_payment_status,
)
from ..services.readiness import build_enrollment_readiness_payload
from ..services.vehicles import deactivate_school_vehicle

__all__ = (
    "APIView",
    "AVAILABILITY_VIEW_PERMISSION_KEYS",
    "AllowAny",
    "AvailabilityWriteSerializer",
    "Avg",
    "Count",
    "CourseDocument",
    "CourseDocumentStatus",
    "CourseDocumentUpdateSerializer",
    "CourseEnrollment",
    "CourseEnrollmentCreateSerializer",
    "CourseEnrollmentSerializer",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamListResponseSerializer",
    "CourseExamSerializer",
    "CourseExamStatus",
    "CourseExamUpdateSerializer",
    "CourseExamWriteSerializer",
    "CoursePayment",
    "CoursePaymentStatus",
    "CourseReadinessSerializer",
    "CourseReadinessUpdateSerializer",
    "DOCUMENT_MANAGE_PERMISSION_KEYS",
    "DOCUMENT_VIEW_PERMISSION_KEYS",
    "DashboardNavStateSerializer",
    "DrivingLesson",
    "DrivingLessonCancelSerializer",
    "DrivingLessonSerializer",
    "DrivingLessonStatus",
    "DrivingLessonWriteSerializer",
    "DrivingSchool",
    "DrivingSchoolSearchResponseSerializer",
    "EMPTY_WORK_PERMISSIONS",
    "EXAM_MANAGE_PERMISSION_KEYS",
    "EXAM_VIEW_PERMISSION_KEYS",
    "F",
    "FINANCE_PAYMENT_STATUSES",
    "FINANCE_PAYMENT_STATUS_MISSING",
    "FINANCE_VIEW_PERMISSION_KEYS",
    "HttpResponse",
    "INSTRUCTOR_AVAILABILITY_MANAGE_PERMISSION_KEYS",
    "INSTRUCTOR_WORK_PERMISSIONS",
    "InstructorAvailabilityProfileSerializer",
    "InstructorAvailabilitySlot",
    "IsAuthenticated",
    "LESSON_MANAGE_PERMISSION_KEYS",
    "LESSON_VIEW_PERMISSION_KEYS",
    "LicenseCategory",
    "MONTH_LABELS",
    "Min",
    "MyInstructorAvailabilitySerializer",
    "PRICING_MANAGE_PERMISSION_KEYS",
    "PRICING_VIEW_PERMISSION_KEYS",
    "PermissionDenied",
    "Prefetch",
    "PublicCourseOfferDetailSerializer",
    "PublicDrivingSchoolDetailSerializer",
    "Q",
    "REPORT_VIEW_PERMISSION_KEYS",
    "REVIEW_VIEW_PERMISSION_KEYS",
    "Response",
    "SCHOOL_AVAILABILITY_MANAGE_PERMISSION_KEYS",
    "SCHOOL_SETTINGS_VIEW_PERMISSION_KEYS",
    "STAFF_MANAGE_PERMISSION_KEYS",
    "STAFF_ROLE_FILTERS",
    "STAFF_VIEW_PERMISSION_KEYS",
    "STUDENT_MANAGE_PERMISSION_KEYS",
    "STUDENT_VIEW_PERMISSION_KEYS",
    "SchoolAnnouncement",
    "SchoolAnnouncementSerializer",
    "SchoolAnnouncementVisibility",
    "SchoolAnnouncementWriteSerializer",
    "SchoolAvailabilitySerializer",
    "SchoolCourseDocumentListResponseSerializer",
    "SchoolCourseDocumentSerializer",
    "SchoolCourseOffer",
    "SchoolCourseOfferManagementSerializer",
    "SchoolCourseOfferWriteSerializer",
    "SchoolDashboardSerializer",
    "SchoolFinanceOverviewSerializer",
    "SchoolMembershipDetailSerializer",
    "SchoolMembershipSerializer",
    "SchoolReview",
    "SchoolStaffDetailSerializer",
    "SchoolStaffJoinRequest",
    "SchoolStaffJoinRequestCreateSerializer",
    "SchoolStaffJoinRequestSerializer",
    "SchoolStaffJoinRequestStatus",
    "SchoolStaffListResponseSerializer",
    "SchoolStaffMembership",
    "SchoolStudentDetailSerializer",
    "SchoolStudentListResponseSerializer",
    "SchoolVehicle",
    "SchoolVehicleSerializer",
    "SchoolVehicleStatus",
    "SchoolVehicleWriteSerializer",
    "Sum",
    "UserConnectionsSerializer",
    "UserNotification",
    "UserNotificationPreferences",
    "UserNotificationPriority",
    "UserNotificationStatus",
    "UserNotificationType",
    "VEHICLE_MANAGE_PERMISSION_KEYS",
    "VEHICLE_VIEW_PERMISSION_KEYS",
    "ValidationError",
    "active_course_offers",
    "apply_school_document_filters",
    "apply_school_exam_filters",
    "apply_school_finance_filters",
    "apply_school_lesson_filters",
    "apply_school_student_filters",
    "apply_school_vehicle_filters",
    "build_course_readiness_payload",
    "build_date_exceptions",
    "build_enrollment_readiness_payload",
    "build_finance_category_totals",
    "build_finance_monthly_revenue",
    "build_finance_payment_row",
    "build_finance_payment_rows",
    "build_finance_summary",
    "build_instructor_availability_profile",
    "build_lesson_serializer_context",
    "build_lesson_time_label",
    "build_school_availability_payload",
    "build_school_dashboard_payload",
    "build_school_finance_csv_response",
    "build_school_finance_overview_payload",
    "build_weekly_availability",
    "can_complete_driving_lesson",
    "can_manage_driving_lesson",
    "can_view_dashboard_lessons",
    "create_exam_notification",
    "create_lesson_notification",
    "csv",
    "datetime",
    "deactivate_school_vehicle",
    "empty_weekly_availability",
    "ensure_school_course_documents",
    "finance_csv_status_label",
    "generics",
    "get_active_staff_memberships",
    "get_availability_slots",
    "get_course_exam_counts",
    "get_course_exam_queryset",
    "get_document_counts",
    "get_driving_lesson_queryset",
    "get_enrollment_category_name",
    "get_finance_outstanding_amount",
    "get_finance_payment_amount",
    "get_finance_payment_status",
    "get_instructor_availability_management_membership",
    "get_instructor_availability_profile",
    "get_lesson_conflict_errors",
    "get_lesson_status_filters",
    "get_local_day_bounds",
    "get_object_or_404",
    "get_positive_int_query_param",
    "get_required_course_document_types",
    "get_schedule_payload_value",
    "get_school_announcement_management_membership",
    "get_school_announcement_membership",
    "get_school_availability_management_membership",
    "get_school_availability_membership",
    "get_school_course_document_queryset",
    "get_school_course_exam_queryset",
    "get_school_dashboard_announcements",
    "get_school_dashboard_finances",
    "get_school_dashboard_lessons",
    "get_school_dashboard_reviews",
    "get_school_dashboard_staff",
    "get_school_dashboard_students",
    "get_school_dashboard_vehicles",
    "get_school_document_management_membership",
    "get_school_document_membership",
    "get_school_exam_management_membership",
    "get_school_exam_membership",
    "get_school_finance_enrollments",
    "get_school_finance_membership",
    "get_school_lesson_management_membership",
    "get_school_lesson_membership",
    "get_school_pricing_management_membership",
    "get_school_pricing_membership",
    "get_school_student_enrollments",
    "get_school_student_management_membership",
    "get_school_student_membership",
    "get_school_vehicle_management_membership",
    "get_school_vehicle_membership",
    "get_school_vehicle_queryset",
    "get_staff_join_request_management_membership",
    "get_staff_list_membership",
    "get_staff_member_status",
    "get_staff_membership_with_permissions",
    "get_student_course_status_filter",
    "get_user_course_enrollments",
    "get_user_display_name",
    "get_user_learning_hidden",
    "has_any_work_permission",
    "has_full_staff_access",
    "is_lesson_within_availability",
    "normalize_local_time",
    "order_course_exams",
    "order_school_student_enrollments",
    "parse_date_query_param",
    "parse_finance_date_param",
    "replace_availability_slots",
    "resolve_scheduled_lesson_payload",
    "status",
    "sync_required_course_documents",
    "time",
    "timedelta",
    "timezone",
    "transaction",
    "update_enrollment_next_lesson",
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






































































def active_course_offers():
    return SchoolCourseOffer.objects.filter(
        is_active=True,
        accepts_enrollments=True,
        category__is_active=True,
        school__is_active=True,
    ).select_related("category", "school")








STAFF_ROLE_FILTERS = {
    "instructor": Q(position__icontains="instruktor"),
    "office": Q(position__icontains="biuro"),
    "admin": Q(position__icontains="admin"),
    "owner": Q(position__icontains="właściciel") | Q(position__icontains="owner"),
    "manager": Q(position__icontains="manager") | Q(position__icontains="menedżer"),
}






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
