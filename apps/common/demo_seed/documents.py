from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseRequirementStatus,
)


READINESS_BY_ENROLLMENT = {
    "student_b": {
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
    "student_a": {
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
    "enrolled_b": {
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
        "notes": "Nowy kursant przed pierwszym spotkaniem organizacyjnym.",
    },
    "paperwork_b": {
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
        "notes": "Kursant zatrzymany na formalnościach: brakuje PKK i orzeczenia lekarskiego.",
    },
    "exam_ready_b": {
        "pkk_number": "PKK-DEMO-004",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Kursant gotowy do zapisania na egzamin państwowy.",
    },
    "failed_exam_b": {
        "pkk_number": "PKK-DEMO-005",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Po niezdanym egzaminie praktycznym WORD, zaplanowano pakiet jazd doszkalających.",
    },
    "passed_b": {
        "pkk_number": "PKK-DEMO-006",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Kurs zakończony po zdanym egzaminie praktycznym.",
    },
}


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


def create_demo_readiness(*, enrollments, manager, now):
    for enrollment_key, defaults in READINESS_BY_ENROLLMENT.items():
        enrollment = enrollments[enrollment_key]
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
