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


def get_requirement_status(enrollment):
    """The row if there is one, otherwise an unsaved one carrying the defaults.

    A checklist does not need to create the row to render the same answer.
    """
    return CourseRequirementStatus.objects.filter(
        enrollment=enrollment
    ).first() or CourseRequirementStatus(enrollment=enrollment)


def get_enrollment_license_category(enrollment):
    course_offer = getattr(enrollment, "course_offer", None)
    category = getattr(course_offer, "category", None)
    if category is not None:
        return category

    return LicenseCategory.objects.filter(code=enrollment.category).first()


# "Not resolved yet" and "not in the catalog" are different answers: the
# second must not trigger a lookup that would only find the same nothing.
_UNRESOLVED = object()


def is_guardian_consent_required(enrollment, category=_UNRESOLVED):
    if category is _UNRESOLVED:
        category = get_enrollment_license_category(enrollment)
    if category is not None and not category.requires_guardian_consent_under_18:
        return False
    # Minority is fixed on the day training started, because checking against
    # today made the requirement evaporate when the learner turned 18 mid-course.
    # Clamped to today, so a future start date cannot age a minor into an adult.
    reference_date = min(enrollment.started_at, timezone.localdate())
    return is_user_minor(enrollment.user, today=reference_date)


def get_required_course_document_types(enrollment, category=_UNRESOLVED):
    """The document types this course has to collect.

    ``category`` lets a caller pass a catalog row it already resolved, None included.
    """
    if category is _UNRESOLVED:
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


def get_required_course_document_types_for(enrollments):
    """The required types of many courses, keyed by enrollment id.

    One catalog lookup for all the courses without an offer, rather than one each.
    """
    enrollments = list(enrollments)
    codes = {
        enrollment.category for enrollment in enrollments if enrollment.course_offer_id is None
    }
    categories_by_code = (
        {category.code: category for category in LicenseCategory.objects.filter(code__in=codes)}
        if codes
        else {}
    )
    # A course with an offer keeps the offer's category, as the single-course
    # helper does; the catalog map answers only for the courses without one.
    return {
        enrollment.pk: (
            get_required_course_document_types(enrollment)
            if enrollment.course_offer_id is not None
            else get_required_course_document_types(
                enrollment,
                category=categories_by_code.get(enrollment.category),
            )
        )
        for enrollment in enrollments
    }
