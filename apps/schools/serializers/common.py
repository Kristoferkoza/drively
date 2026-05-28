import uuid
from datetime import time

from django.utils import timezone
from rest_framework import serializers

from apps.licensing.models import LicenseCategory
from apps.licensing.services import build_eligibility

from ..constants import EMPTY_WORK_PERMISSIONS, WORK_PERMISSION_LABELS
from ..models import (
    AvailabilityWeekday,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseEnrollmentStatus,
    CoursePayment,
    CoursePaymentProvider,
    CourseRequirementStatus,
    DrivingLesson,
    DrivingLessonStatus,
    CoursePaymentStatus,
    DrivingSchool,
    SchoolAnnouncement,
    SchoolAnnouncementVisibility,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)

from ..services.readiness import (
    build_course_readiness_payload,
    build_document_requirement_item,
    build_enrollment_readiness_payload,
    build_readiness_payload,
    build_requirement_item,
    get_course_document_meta,
    get_course_documents_for_enrollment,
    get_enrollment_license_category,
    get_exam_display_label,
    get_initial_document_defaults,
    get_or_create_requirement_status,
    get_required_course_document_types,
    get_requirement_status,
    is_document_accepted,
    is_guardian_consent_required,
    is_user_minor,
    sync_readiness_from_document,
    sync_readiness_from_documents,
    sync_readiness_from_exam,
    sync_readiness_from_exams,
    sync_required_course_documents,
    sync_requirement_status_from_documents,
    sync_requirement_status_from_exams,
    update_manual_readiness,
)

__all__ = (
    "AvailabilityWeekday",
    "CourseDocument",
    "CourseDocumentAttachment",
    "CourseDocumentStatus",
    "CourseDocumentType",
    "CourseEnrollment",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamStatus",
    "CourseExamType",
    "CoursePayment",
    "CoursePaymentProvider",
    "CoursePaymentStatus",
    "CourseRequirementStatus",
    "DrivingLesson",
    "DrivingLessonStatus",
    "DrivingSchool",
    "EMPTY_WORK_PERMISSIONS",
    "LicenseCategory",
    "SchoolAnnouncement",
    "SchoolAnnouncementVisibility",
    "SchoolCourseExtra",
    "SchoolCourseOffer",
    "SchoolInstructor",
    "SchoolReview",
    "SchoolReviewStatus",
    "SchoolStaffJoinRequest",
    "SchoolStaffJoinRequestStatus",
    "SchoolStaffMembership",
    "SchoolVehicle",
    "SchoolVehicleStatus",
    "VehicleTransmission",
    "WEEKDAY_KEYS",
    "WEEKDAY_KEY_TO_VALUE",
    "WEEKDAY_VALUE_TO_KEY",
    "WORK_PERMISSION_LABELS",
    "WorkPermissionsSerializerMixin",
    "build_course_readiness_payload",
    "build_enrollment_readiness_payload",
    "build_readiness_payload",
    "build_date_exceptions",
    "build_document_requirement_item",
    "build_eligibility",
    "build_requirement_item",
    "build_weekly_availability",
    "empty_weekly_availability",
    "format_availability_time",
    "get_course_document_meta",
    "get_course_documents_for_enrollment",
    "get_enrollment_license_category",
    "get_exam_display_label",
    "get_initial_document_defaults",
    "get_or_create_requirement_status",
    "get_required_course_document_types",
    "get_requirement_status",
    "get_user_display_name",
    "is_document_accepted",
    "is_guardian_consent_required",
    "is_user_minor",
    "serializers",
    "sync_readiness_from_document",
    "sync_readiness_from_documents",
    "sync_readiness_from_exam",
    "sync_readiness_from_exams",
    "sync_required_course_documents",
    "sync_requirement_status_from_documents",
    "sync_requirement_status_from_exams",
    "update_manual_readiness",
    "time",
    "timezone",
    "uuid",
)


class WorkPermissionsSerializerMixin:
    permissions = serializers.SerializerMethodField()

    def get_permissions(self, membership):
        return {**EMPTY_WORK_PERMISSIONS, **(membership.permissions or {})}
def get_user_display_name(user):
    full_name = f"{user.first_name} {user.last_name}".strip()
    return full_name or user.email
WEEKDAY_KEYS = (
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
)
WEEKDAY_KEY_TO_VALUE = {
    "MONDAY": AvailabilityWeekday.MONDAY,
    "TUESDAY": AvailabilityWeekday.TUESDAY,
    "WEDNESDAY": AvailabilityWeekday.WEDNESDAY,
    "THURSDAY": AvailabilityWeekday.THURSDAY,
    "FRIDAY": AvailabilityWeekday.FRIDAY,
    "SATURDAY": AvailabilityWeekday.SATURDAY,
    "SUNDAY": AvailabilityWeekday.SUNDAY,
}
WEEKDAY_VALUE_TO_KEY = {value: key for key, value in WEEKDAY_KEY_TO_VALUE.items()}


def empty_weekly_availability():
    return {day: {"enabled": False, "ranges": []} for day in WEEKDAY_KEYS}


def format_availability_time(value):
    return value.strftime("%H:%M")


def build_weekly_availability(slots):
    availability = empty_weekly_availability()
    for slot in slots:
        if slot.weekday is None or not slot.is_available:
            continue

        day_key = WEEKDAY_VALUE_TO_KEY.get(slot.weekday)
        if day_key is None:
            continue

        availability[day_key]["enabled"] = True
        availability[day_key]["ranges"].append(
            {
                "from": format_availability_time(slot.starts_at),
                "to": format_availability_time(slot.ends_at),
            }
        )

    for day in availability.values():
        day["ranges"].sort(key=lambda item: item["from"])
    return availability


def build_date_exceptions(slots):
    return [
        {
            "uuid": str(slot.uuid),
            "date": slot.date.isoformat(),
            "from": format_availability_time(slot.starts_at),
            "to": format_availability_time(slot.ends_at),
            "isAvailable": slot.is_available,
            "note": slot.note,
        }
        for slot in slots
        if slot.date is not None
    ]
