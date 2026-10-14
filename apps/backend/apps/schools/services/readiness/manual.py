from django.db import transaction
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.common.exceptions import StaleWrite, is_stale_write
from apps.schools.models import CourseEnrollment, CourseRequirementStatus
from apps.schools.services.candidate_profile import (
    apply_borrow_flags,
    get_or_create_for_enrollment,
)

from .documents import sync_required_course_documents
from .requirements import get_or_create_requirement_status

READINESS_SAVE_CONFLICT_MESSAGE = (
    "Ktoś zapisał zmianę w checkliście, zanim Twoja zdążyła się zapisać. Otwórz "
    "formularz ponownie, aby wprowadzić zmianę na aktualny stan."
)

# Documents and the PKK number are not here: the office records both on the
# document itself, which is the one place their state is read from.
READINESS_MANUAL_FIELD_MAP = {
    "medicalCertificateValidUntil": "medical_certificate_valid_until",
    "theoryCompleted": "theory_completed",
    "theoryPassedInWord": "theory_passed_in_word",
    "firstAidCompleted": "first_aid_completed",
    "internalExamRequired": "internal_exam_required",
    "internalTheoryExamPassed": "internal_theory_exam_passed",
    "internalPracticalExamPassed": "internal_practical_exam_passed",
    "notes": "notes",
}

# The fields existed and nothing wrote to them, so the package showed a gap
# nobody could close. The boxes keep their payload names but now steer the
# candidate profile, because collecting one is a state of the profile (§ 8).
READINESS_BORROW_KEYS = ("pkkDownloaded", "pkkReturned")


def _refuse_moved_ticks_on_closed_course(enrollment, validated_data):
    """A closed course no longer reaches the profile, so its ticks can only repeat what closing froze."""
    frozen = {
        "pkkDownloaded": enrollment.closed_pkk_downloaded_at is not None,
        "pkkReturned": enrollment.closed_pkk_returned_at is not None,
    }
    if any(validated_data.get(key) not in (None, frozen[key]) for key in READINESS_BORROW_KEYS):
        raise DRFValidationError(
            {"detail": "Kurs jest zamknięty, obiegu profilu PKK nie można już zmienić."},
            code="course_closed",
        )


def _sync_candidate_profile(requirement_status, validated_data):
    """Route the borrow ticks to the profile that owns them.

    None when the form said nothing, so an unrelated edit creates no empty profile.
    """
    if not any(key in validated_data for key in READINESS_BORROW_KEYS):
        return None

    enrollment = requirement_status.enrollment
    if enrollment.closed_at is not None:
        _refuse_moved_ticks_on_closed_course(enrollment, validated_data)
        return None

    profile = get_or_create_for_enrollment(enrollment)
    ticks = {key: validated_data.get(key) for key in READINESS_BORROW_KEYS}
    if requirement_status.candidate_profile_id != profile.id:
        # A form not linked to the profile showed both boxes empty, so its false is silence.
        ticks = {key: value or None for key, value in ticks.items()}
    apply_borrow_flags(
        profile,
        school=enrollment.school,
        downloaded=ticks["pkkDownloaded"],
        returned=ticks["pkkReturned"],
    )
    profile.refresh_from_db()
    return profile


def _refuse_stale_save(enrollment, expected_updated_at):
    current_updated_at = (
        CourseRequirementStatus.objects.filter(enrollment=enrollment)
        .values_list("updated_at", flat=True)
        .first()
    )
    if expected_updated_at is None:
        stale = current_updated_at is not None
    else:
        stale = current_updated_at is None or is_stale_write(
            expected_updated_at, current_updated_at
        )
    if stale:
        raise StaleWrite(READINESS_SAVE_CONFLICT_MESSAGE)


@transaction.atomic
def update_manual_readiness(enrollment, validated_data, *, updated_by):
    # The enrollment, not the status row, because two first saves find no row to lock.
    CourseEnrollment.objects.select_for_update(of=("self",)).get(pk=enrollment.pk)
    # A client that sends no version saves unconditionally, as an exam update does.
    if "expectedUpdatedAt" in validated_data:
        _refuse_stale_save(enrollment, validated_data["expectedUpdatedAt"])

    requirement_status = get_or_create_requirement_status(enrollment)
    for input_key, model_field in READINESS_MANUAL_FIELD_MAP.items():
        if input_key in validated_data:
            setattr(requirement_status, model_field, validated_data[input_key])

    profile = _sync_candidate_profile(requirement_status, validated_data)
    if profile is not None:
        requirement_status.candidate_profile = profile

    requirement_status.updated_by = updated_by
    requirement_status.save()
    # A write path, so the placeholder a grown catalog asks for is added here and
    # the office can then handle it on the document.
    sync_required_course_documents(enrollment)

    return requirement_status
