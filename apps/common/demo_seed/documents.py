from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseRequirementStatus,
)


def set_demo_document(enrollment, document_type, accepted, *, verified_by, number=""):
    document, _ = CourseDocument.objects.update_or_create(
        enrollment=enrollment,
        type=document_type,
        defaults={
            "status": (
                CourseDocumentStatus.ACCEPTED
                if accepted
                else CourseDocumentStatus.MISSING
            ),
            "document_number": number,
            "verified_by": verified_by if accepted else None,
            "verified_at": timezone.now() if accepted else None,
        },
    )
    return document


def create_demo_readiness(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    perfect_vmax_enrollment,
    manager,
    now,
):
    readiness_specs = [
        (
            student_auto_enrollment,
            {
                "pkk_number": "PKK-DEMO-001",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": False,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": False,
                "internal_practical_exam_passed": False,
                "notes": "Kursant ma komplet dokumentów, ale musi dokończyć teorię i jazdy.",
            },
        ),
        (
            student_vmax_enrollment,
            {
                "pkk_number": "PKK-DEMO-002",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": True,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": True,
                "internal_practical_exam_passed": True,
                "notes": "Historyczny kurs ukończony i gotowy do archiwizacji.",
            },
        ),
        (
            fresh_auto_enrollment,
            {
                "pkk_number": "",
                "pkk_completed": False,
                "medical_certificate_completed": False,
                "guardian_consent_completed": False,
                "theory_completed": False,
                "theory_passed_in_word": False,
                "first_aid_completed": False,
                "internal_exam_required": True,
                "internal_theory_exam_passed": False,
                "internal_practical_exam_passed": False,
                "notes": "Nowy kursant do przetestowania brakujących dokumentów.",
            },
        ),
        (
            perfect_vmax_enrollment,
            {
                "pkk_number": "PKK-DEMO-003",
                "pkk_completed": True,
                "medical_certificate_completed": True,
                "guardian_consent_completed": False,
                "theory_completed": True,
                "theory_passed_in_word": False,
                "first_aid_completed": True,
                "internal_exam_required": True,
                "internal_theory_exam_passed": True,
                "internal_practical_exam_passed": False,
                "notes": "Brakuje jeszcze egzaminu wewnętrznego praktycznego i części jazd.",
            },
        ),
    ]

    for enrollment, defaults in readiness_specs:
        CourseRequirementStatus.objects.update_or_create(
            enrollment=enrollment,
            defaults={**defaults, "updated_by": manager},
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.PKK,
            defaults["pkk_completed"],
            verified_by=manager,
            number=defaults["pkk_number"],
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.MEDICAL_CERTIFICATE,
            defaults["medical_certificate_completed"],
            verified_by=manager,
        )
        set_demo_document(
            enrollment,
            CourseDocumentType.GUARDIAN_CONSENT,
            defaults["guardian_consent_completed"],
            verified_by=manager,
        )
