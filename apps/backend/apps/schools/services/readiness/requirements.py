from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import CourseDocumentType, CourseRequirementStatus


def is_user_minor(user, today=None):
    birth_date = getattr(user, "birth_date", None)
    if birth_date is None:
        return False

    today = today or timezone.localdate()
    age = (
        today.year
        - birth_date.year
        - ((today.month, today.day) < (birth_date.month, birth_date.day))
    )
    return age < 18


def get_or_create_requirement_status(enrollment):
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
    # QA-WEB-032: minority is fixed at the moment the obligation arose, the
    # day training started, not at the moment someone happens to look at the
    # screen. Checking against today's date made the requirement, and its
    # unmet state, evaporate the instant the student turned 18 mid-course.
    # Clamped to today: a future `started_at` (e.g. a roster import row dated
    # ahead) must not let a currently-minor student compute as already adult.
    reference_date = min(enrollment.started_at, timezone.localdate())
    return is_user_minor(enrollment.user, today=reference_date)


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
