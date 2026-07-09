from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
)

from .requirements import get_or_create_requirement_status

READINESS_MANUAL_FIELD_MAP = {
    "pkkNumber": "pkk_number",
    "pkkCompleted": "pkk_completed",
    "medicalCertificateCompleted": "medical_certificate_completed",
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

READINESS_DOCUMENT_FIELD_MAP = {
    "pkkCompleted": CourseDocumentType.PKK,
    "medicalCertificateCompleted": CourseDocumentType.MEDICAL_CERTIFICATE,
    "guardianConsentCompleted": CourseDocumentType.GUARDIAN_CONSENT,
    "psychologicalCertificateCompleted": CourseDocumentType.PSYCHOLOGICAL_CERTIFICATE,
}


def update_manual_readiness(enrollment, validated_data, *, updated_by):
    requirement_status = get_or_create_requirement_status(enrollment)
    for input_key, model_field in READINESS_MANUAL_FIELD_MAP.items():
        if input_key in validated_data:
            setattr(requirement_status, model_field, validated_data[input_key])

    requirement_status.updated_by = updated_by
    requirement_status.save()

    for input_key, document_type in READINESS_DOCUMENT_FIELD_MAP.items():
        if input_key not in validated_data:
            continue

        completed = validated_data[input_key]
        document_status = (
            CourseDocumentStatus.ACCEPTED if completed else CourseDocumentStatus.MISSING
        )
        document, _ = CourseDocument.objects.get_or_create(
            enrollment=enrollment,
            type=document_type,
        )
        document.status = document_status
        if input_key == "pkkCompleted":
            document.document_number = requirement_status.pkk_number
        document.verified_by = updated_by if completed else None
        document.verified_at = timezone.now() if completed else None
        document.save()

    return requirement_status
