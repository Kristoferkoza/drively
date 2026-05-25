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
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseEnrollmentStatus,
    CoursePayment,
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
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
    VehicleTransmission,
)

__all__ = (
    "AvailabilityWeekday",
    "CourseDocument",
    "CourseDocumentStatus",
    "CourseDocumentType",
    "CourseEnrollment",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamStatus",
    "CourseExamType",
    "CoursePayment",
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
    "get_required_course_document_types",
    "get_requirement_status",
    "get_user_display_name",
    "is_document_accepted",
    "is_guardian_consent_required",
    "is_user_minor",
    "serializers",
    "sync_required_course_documents",
    "sync_requirement_status_from_documents",
    "sync_requirement_status_from_exams",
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
def is_user_minor(user, today=None):
    birth_date = getattr(user, "birth_date", None)
    if birth_date is None:
        return False

    today = today or timezone.localdate()
    age = today.year - birth_date.year - (
        (today.month, today.day) < (birth_date.month, birth_date.day)
    )
    return age < 18


def get_requirement_status(enrollment):
    status, _ = CourseRequirementStatus.objects.get_or_create(enrollment=enrollment)
    return status


def get_enrollment_license_category(enrollment):
    course_offer = getattr(enrollment, "course_offer", None)
    category = getattr(course_offer, "category", None)
    if category is not None:
        return category

    return LicenseCategory.objects.filter(code=enrollment.category).first()


def is_guardian_consent_required(enrollment, category=None):
    category = category or get_enrollment_license_category(enrollment)
    if category is not None and not category.requires_guardian_consent_under_18:
        return False
    return is_user_minor(enrollment.user)


def get_required_course_document_types(enrollment):
    category = get_enrollment_license_category(enrollment)
    document_types = [
        CourseDocumentType.PKK,
        CourseDocumentType.MEDICAL_CERTIFICATE,
    ]

    if is_guardian_consent_required(enrollment, category):
        document_types.append(CourseDocumentType.GUARDIAN_CONSENT)

    if category is not None and category.requires_psychological_certificate:
        document_types.append(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE)

    return tuple(document_types)


def get_course_document_meta(document_type):
    if document_type == CourseDocumentType.PKK:
        return {
            "label": "Numer PKK",
            "description": (
                "Profil Kandydata na Kierowcę identyfikuje kursanta w urzędzie, "
                "OSK i WORD."
            ),
        }
    if document_type == CourseDocumentType.MEDICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie lekarskie",
            "description": "Potwierdzenie braku przeciwwskazań zdrowotnych do kierowania pojazdem.",
        }
    if document_type == CourseDocumentType.GUARDIAN_CONSENT:
        return {
            "label": "Zgoda rodzica lub opiekuna",
            "description": "Wymagana dla kursantów niepełnoletnich.",
        }
    if document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE:
        return {
            "label": "Orzeczenie psychologiczne",
            "description": "Wymagane dla kategorii zawodowych i ciężkich wskazanych w katalogu prawa jazdy.",
        }
    return {
        "label": "Inny dokument",
        "description": "Dodatkowy dokument wymagany przez szkołę.",
    }


def is_document_accepted(document):
    return document is not None and document.status == CourseDocumentStatus.ACCEPTED


def get_initial_document_defaults(document_type, requirement_status):
    status = CourseDocumentStatus.MISSING
    document_number = ""

    if document_type == CourseDocumentType.PKK and requirement_status.pkk_completed:
        status = CourseDocumentStatus.ACCEPTED
        document_number = requirement_status.pkk_number
    elif (
        document_type == CourseDocumentType.MEDICAL_CERTIFICATE
        and requirement_status.medical_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.GUARDIAN_CONSENT
        and requirement_status.guardian_consent_completed
    ):
        status = CourseDocumentStatus.ACCEPTED
    elif (
        document_type == CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE
        and requirement_status.psychological_certificate_completed
    ):
        status = CourseDocumentStatus.ACCEPTED

    return {"status": status, "document_number": document_number}


def sync_required_course_documents(enrollment):
    requirement_status = get_requirement_status(enrollment)
    for document_type in get_required_course_document_types(enrollment):
        CourseDocument.objects.get_or_create(
            enrollment=enrollment,
            type=document_type,
            defaults=get_initial_document_defaults(document_type, requirement_status),
        )

    return get_course_documents_for_enrollment(enrollment)


def get_course_documents_for_enrollment(enrollment):
    required_types = get_required_course_document_types(enrollment)
    required_order = {document_type: index for index, document_type in enumerate(required_types)}
    fallback_order = len(required_order)
    documents = list(
        CourseDocument.objects.filter(enrollment=enrollment)
        .select_related("verified_by", "enrollment", "enrollment__user")
        .order_by("type", "id")
    )
    return sorted(
        documents,
        key=lambda document: (
            required_order.get(document.type, fallback_order),
            document.type,
            document.id,
        ),
    )


def sync_requirement_status_from_documents(enrollment, *, updated_by):
    requirement_status = get_requirement_status(enrollment)
    documents_by_type = {
        document.type: document for document in CourseDocument.objects.filter(enrollment=enrollment)
    }
    pkk_document = documents_by_type.get(CourseDocumentType.PKK)

    requirement_status.pkk_completed = is_document_accepted(pkk_document)
    requirement_status.medical_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE)
    )
    requirement_status.guardian_consent_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT)
    )
    requirement_status.psychological_certificate_completed = is_document_accepted(
        documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE)
    )
    if pkk_document is not None:
        requirement_status.pkk_number = pkk_document.document_number
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "pkk_completed",
            "medical_certificate_completed",
            "guardian_consent_completed",
            "psychological_certificate_completed",
            "pkk_number",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


def build_requirement_item(key, label, completed, *, required=True, automatic=False, description=""):
    if not required:
        status = "NOT_REQUIRED"
    elif completed:
        status = "COMPLETED"
    else:
        status = "MISSING"

    return {
        "key": key,
        "label": label,
        "description": description,
        "status": status,
        "required": required,
        "automatic": automatic,
    }


def build_document_requirement_item(document_type, document, *, required=True):
    meta = get_course_document_meta(document_type)
    return build_requirement_item(
        document_type.lower(),
        meta["label"],
        is_document_accepted(document),
        required=required,
        description=meta["description"],
    )


def build_course_readiness_payload(enrollment):
    requirement_status = get_requirement_status(enrollment)
    required_document_types = get_required_course_document_types(enrollment)
    documents = sync_required_course_documents(enrollment)
    documents_by_type = {document.type: document for document in documents}
    guardian_required = CourseDocumentType.GUARDIAN_CONSENT in required_document_types
    psychological_certificate_required = (
        CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE in required_document_types
    )
    practice_completed = enrollment.practice_done >= enrollment.practice_required
    first_aid_completed = (
        requirement_status.first_aid_completed
        or enrollment.first_aid_done >= enrollment.first_aid_required
    )
    theory_completed = (
        requirement_status.theory_completed
        or requirement_status.theory_passed_in_word
        or enrollment.theory_done >= enrollment.theory_required
    )
    documents_ready = all(
        is_document_accepted(documents_by_type.get(document_type))
        for document_type in required_document_types
    )
    internal_theory_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_theory_exam_passed
    )
    internal_practical_ready = (
        not requirement_status.internal_exam_required
        or requirement_status.internal_practical_exam_passed
    )
    theory_exam_ready = documents_ready
    practical_exam_ready = (
        documents_ready
        and theory_completed
        and first_aid_completed
        and practice_completed
        and internal_theory_ready
        and internal_practical_ready
    )

    items = [
        build_document_requirement_item(
            CourseDocumentType.PKK,
            documents_by_type.get(CourseDocumentType.PKK),
        ),
        build_document_requirement_item(
            CourseDocumentType.MEDICAL_CERTIFICATE,
            documents_by_type.get(CourseDocumentType.MEDICAL_CERTIFICATE),
        ),
        build_document_requirement_item(
            CourseDocumentType.GUARDIAN_CONSENT,
            documents_by_type.get(CourseDocumentType.GUARDIAN_CONSENT),
            required=guardian_required,
        ),
    ]
    if psychological_certificate_required:
        items.append(
            build_document_requirement_item(
                CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE,
                documents_by_type.get(CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE),
            )
        )

    items.extend(
        [
            build_requirement_item(
                "theory",
                "Teoria ukończona lub zdana w WORD",
                theory_completed,
                automatic=(
                    enrollment.theory_done >= enrollment.theory_required
                    or requirement_status.theory_passed_in_word
                ),
                description="Spełnione po ukończeniu teorii w aplikacji albo po oznaczeniu zdanej teorii w WORD.",
            ),
            build_requirement_item(
                "firstAid",
                "Pierwsza pomoc",
                first_aid_completed,
                automatic=enrollment.first_aid_done >= enrollment.first_aid_required,
            ),
            build_requirement_item(
                "practice",
                "Wymagane godziny praktyki",
                practice_completed,
                automatic=True,
                description=(
                    f"Zrealizowano {enrollment.practice_done} z "
                    f"{enrollment.practice_required} wymaganych godzin."
                ),
            ),
            build_requirement_item(
                "internalTheoryExam",
                "Egzamin wewnętrzny teoretyczny",
                requirement_status.internal_theory_exam_passed,
                required=requirement_status.internal_exam_required,
            ),
            build_requirement_item(
                "internalPracticalExam",
                "Egzamin wewnętrzny praktyczny",
                requirement_status.internal_practical_exam_passed,
                required=requirement_status.internal_exam_required,
            ),
            build_requirement_item(
                "theoryExamReady",
                "Gotowość do egzaminu teoretycznego",
                theory_exam_ready,
                automatic=True,
                description="Wymaga kompletu dokumentów formalnych.",
            ),
            build_requirement_item(
                "practicalExamReady",
                "Gotowość do egzaminu praktycznego",
                practical_exam_ready,
                automatic=True,
                description="Wymaga dokumentów, teorii, pierwszej pomocy, jazd i egzaminów wewnętrznych.",
            ),
        ]
    )

    if practical_exam_ready:
        summary_status = "READY_FOR_PRACTICAL_EXAM"
        badge_label = "Gotowy do egzaminu"
    elif not documents_ready:
        summary_status = "MISSING_DOCUMENTS"
        badge_label = "Brakuje dokumentów"
    elif not practice_completed:
        summary_status = "MISSING_LESSONS"
        badge_label = "Brakuje jazd"
    else:
        summary_status = "IN_PROGRESS"
        badge_label = "W trakcie"

    return {
        "status": summary_status,
        "badgeLabel": badge_label,
        "theoryExamReady": theory_exam_ready,
        "practicalExamReady": practical_exam_ready,
        "guardianConsentRequired": guardian_required,
        "psychologicalCertificateRequired": psychological_certificate_required,
        "pkkNumber": documents_by_type.get(CourseDocumentType.PKK).document_number
        if documents_by_type.get(CourseDocumentType.PKK) is not None
        else requirement_status.pkk_number,
        "notes": requirement_status.notes,
        "updatedAt": requirement_status.updated_at,
        "items": items,
        "documents": documents,
        "manual": requirement_status,
    }
def get_exam_display_label(exam):
    kind_label = "wewnętrzny" if exam.kind == CourseExamKind.INTERNAL else "WORD"
    type_label = "teoretyczny" if exam.type == CourseExamType.THEORY else "praktyczny"
    return f"Egzamin {kind_label} {type_label}"


def sync_requirement_status_from_exams(enrollment, *, updated_by):
    requirement_status = get_requirement_status(enrollment)
    exams = CourseExam.objects.filter(enrollment=enrollment)

    requirement_status.internal_theory_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.internal_practical_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.theory_passed_in_word = exams.filter(
        kind=CourseExamKind.STATE,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "internal_theory_exam_passed",
            "internal_practical_exam_passed",
            "theory_passed_in_word",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status
