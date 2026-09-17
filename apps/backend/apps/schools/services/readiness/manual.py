from apps.schools.services.candidate_profile import (
    apply_borrow_flags,
    get_or_create_for_enrollment,
)

from .documents import sync_required_course_documents
from .requirements import get_or_create_requirement_status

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


def _sync_candidate_profile(enrollment, validated_data):
    """Route the borrow ticks to the profile that owns them.

    None when the form said nothing, so an unrelated edit creates no empty profile.
    """
    if not any(key in validated_data for key in READINESS_BORROW_KEYS):
        return None

    profile = get_or_create_for_enrollment(enrollment)
    apply_borrow_flags(
        profile,
        school=enrollment.school,
        downloaded=validated_data.get("pkkDownloaded"),
        returned=validated_data.get("pkkReturned"),
    )
    profile.refresh_from_db()
    return profile


def update_manual_readiness(enrollment, validated_data, *, updated_by):
    requirement_status = get_or_create_requirement_status(enrollment)
    for input_key, model_field in READINESS_MANUAL_FIELD_MAP.items():
        if input_key in validated_data:
            setattr(requirement_status, model_field, validated_data[input_key])

    profile = _sync_candidate_profile(enrollment, validated_data)
    if profile is not None:
        requirement_status.candidate_profile = profile

    requirement_status.updated_by = updated_by
    requirement_status.save()
    # A write path, so the placeholder a grown catalog asks for is added here and
    # the office can then handle it on the document.
    sync_required_course_documents(enrollment)

    return requirement_status
