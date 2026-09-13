from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
)
from apps.schools.services.candidate_profile import (
    apply_borrow_flags,
    assign_number,
    get_or_create_for_enrollment,
    read_for as read_profile_for,
)

from .requirements import (
    get_or_create_requirement_status,
    get_required_course_document_types,
)

READINESS_MANUAL_FIELD_MAP = {
    "pkkCompleted": "pkk_completed",
    "medicalCertificateCompleted": "medical_certificate_completed",
    "medicalCertificateValidUntil": "medical_certificate_valid_until",
    "guardianConsentCompleted": "guardian_consent_completed",
    "psychologicalCertificateCompleted": "psychological_certificate_completed",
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

READINESS_DOCUMENT_FIELD_MAP = {
    "pkkCompleted": CourseDocumentType.PKK,
    "medicalCertificateCompleted": CourseDocumentType.MEDICAL_CERTIFICATE,
    "guardianConsentCompleted": CourseDocumentType.GUARDIAN_CONSENT,
    "psychologicalCertificateCompleted": CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE,
}


def _sync_candidate_profile(enrollment, validated_data):
    """Route the PKK part of the form to the profile that owns it.

    None when the form said nothing, so an unrelated edit creates no empty profile.
    """
    touches_profile = "pkkNumber" in validated_data or any(
        key in validated_data for key in READINESS_BORROW_KEYS
    )
    if not touches_profile:
        return None

    profile = get_or_create_for_enrollment(enrollment)

    if "pkkNumber" in validated_data:
        assign_number(
            profile,
            number=validated_data["pkkNumber"],
            issued_at=profile.issued_at,
        )
        profile.refresh_from_db()

    if any(key in validated_data for key in READINESS_BORROW_KEYS):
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

    required_document_types = get_required_course_document_types(enrollment)
    for input_key, document_type in READINESS_DOCUMENT_FIELD_MAP.items():
        if input_key not in validated_data:
            continue

        # The form submits every checkbox key, including ones it never rendered,
        # so creating a row for a type the course never required would fabricate
        # a requirement. An existing row still updates: it represents something.
        document = CourseDocument.objects.filter(
            enrollment=enrollment,
            type=document_type,
        ).first()
        if document is None:
            if document_type not in required_document_types:
                continue
            # get_or_create, because two concurrent saves both see None above
            # and the loser's plain create would raise instead of finding the row.
            document, _ = CourseDocument.objects.get_or_create(
                enrollment=enrollment,
                type=document_type,
            )

        completed = validated_data[input_key]

        # Ticking is a real decision and always wins. Unticking only reverses
        # that same decision, because the other statuses this checklist never
        # sets were already showing "not completed" before the save.
        if completed:
            document.status = CourseDocumentStatus.ACCEPTED
            document.verified_by = updated_by
            document.verified_at = timezone.now()
        elif document.status == CourseDocumentStatus.ACCEPTED:
            document.status = CourseDocumentStatus.MISSING
            document.verified_by = None
            document.verified_at = None

        if input_key == "pkkCompleted":
            profile = read_profile_for(requirement_status)
            document.document_number = profile.pkk_number if profile else ""
        document.save()

    return requirement_status
