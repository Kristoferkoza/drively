from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseRequirementStatus,
)

READINESS_BY_ENROLLMENT = {
    "student_b": {
        "pkk_number": "93612512320007600001",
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
        "pkk_number": "93612512320007600002",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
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
        "notes": "Kursant zatrzymany na formalnościach: PKK i orzeczenie wymagają poprawy.",
    },
    "exam_ready_b": {
        "pkk_number": "93612512320007600004",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Kursant gotowy do praktycznego egzaminu WORD.",
    },
    "failed_exam_b": {
        "pkk_number": "93612512320007600005",
        "pkk_completed": True,
        "medical_certificate_completed": True,
        "guardian_consent_completed": False,
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": (
            "Po niezdanym egzaminie praktycznym WORD, zaplanowano pakiet jazd doszkalających."
        ),
    },
    "passed_b": {
        "pkk_number": "93612512320007600006",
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


DOCUMENT_SCENARIOS = {
    "student_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.ACCEPTED,
            "number": "93612512320007600001",
            "note": "PKK zweryfikowane przez biuro szkoły.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Orzeczenie ważne przez cały czas trwania kursu.",
        },
        {
            "type": CourseDocumentType.GUARDIAN_CONSENT,
            "status": CourseDocumentStatus.MISSING,
            "note": "Nie dotyczy pełnoletniego kursanta.",
        },
    ),
    "student_a": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.ACCEPTED,
            "number": "93612512320007600002",
            "note": "Historyczne PKK zaakceptowane przy zamknięciu wcześniejszego kursu.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Historyczne orzeczenie lekarskie zaakceptowane.",
        },
        {
            "type": CourseDocumentType.OTHER,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Potwierdzenie zakończenia kursu przeniesione do archiwum.",
        },
    ),
    "enrolled_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.RECEIVED,
            "note": "Kursant podał numer PKK, dokument czeka na pełną weryfikację.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.MISSING,
            "note": "Orzeczenie lekarskie będzie wymagane przed rozpoczęciem jazd.",
        },
        {
            "type": CourseDocumentType.GUARDIAN_CONSENT,
            "status": CourseDocumentStatus.MISSING,
            "note": "Nie dotyczy pełnoletniego kursanta.",
        },
    ),
    "paperwork_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.NEEDS_CORRECTION,
            "note": "Numer PKK nie zgadza się z danymi kursanta, biuro poprosiło o poprawkę.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.REJECTED,
            "note": "Załączone orzeczenie jest nieczytelne i wymaga ponownego dostarczenia.",
        },
        {
            "type": CourseDocumentType.OTHER,
            "status": CourseDocumentStatus.PENDING,
            "note": "Biuro weryfikuje dodatkowe potwierdzenie zmiany wariantu na automat.",
        },
    ),
    "exam_ready_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.ACCEPTED,
            "number": "93612512320007600004",
            "note": "PKK gotowe do obsługi terminu WORD.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Orzeczenie zaakceptowane, brak blokad formalnych.",
        },
        {
            "type": CourseDocumentType.OTHER,
            "status": CourseDocumentStatus.RECEIVED,
            "note": "Potwierdzenie zapisu na egzamin praktyczny czeka na termin z WORD.",
        },
    ),
    "failed_exam_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.ACCEPTED,
            "number": "93612512320007600005",
            "note": "PKK aktywne po nieudanym egzaminie praktycznym.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Orzeczenie nadal ważne dla kolejnego terminu WORD.",
        },
        {
            "type": CourseDocumentType.OTHER,
            "status": CourseDocumentStatus.PENDING,
            "note": "Biuro sprawdza potwierdzenie opłaty za kolejny termin WORD.",
        },
    ),
    "passed_b": (
        {
            "type": CourseDocumentType.PKK,
            "status": CourseDocumentStatus.ACCEPTED,
            "number": "93612512320007600006",
            "note": "PKK zamknięte po zdanym egzaminie praktycznym.",
        },
        {
            "type": CourseDocumentType.MEDICAL_CERTIFICATE,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Orzeczenie zaakceptowane w zakończonym kursie.",
        },
        {
            "type": CourseDocumentType.OTHER,
            "status": CourseDocumentStatus.ACCEPTED,
            "note": "Potwierdzenie zdania egzaminu praktycznego WORD.",
        },
    ),
}

VERIFIED_STATUSES = {
    CourseDocumentStatus.ACCEPTED,
    CourseDocumentStatus.NEEDS_CORRECTION,
    CourseDocumentStatus.REJECTED,
}


def set_demo_document(enrollment, document_data, *, verified_by, verified_at):
    status = document_data["status"]
    is_verified = status in VERIFIED_STATUSES
    document, _ = CourseDocument.objects.update_or_create(
        enrollment=enrollment,
        type=document_data["type"],
        defaults={
            "status": status,
            "document_number": document_data.get("number", ""),
            "note": document_data.get("note", ""),
            "verified_by": verified_by if is_verified else None,
            "verified_at": verified_at if is_verified else None,
        },
    )
    return document


def _demo_candidate_profile(enrollment, pkk_number, now):
    """A profile for the learner and category, when the demo gives them a number.

    The number belongs to the person, not to the course, so the seed creates it
    here and the requirement status only points at it.
    """
    if not pkk_number:
        return None

    profile, _ = CandidateProfile.objects.update_or_create(
        user=enrollment.user,
        category=enrollment.category,
        defaults={
            "pkk_number": pkk_number,
            "status": CandidateProfileStatus.BLOCKED,
            "blocked_by_school": enrollment.school,
            "blocked_at": now,
        },
    )
    return profile


def create_demo_readiness(*, enrollments, manager, now):
    for enrollment_key, defaults in READINESS_BY_ENROLLMENT.items():
        enrollment = enrollments[enrollment_key]
        values = dict(defaults)
        profile = _demo_candidate_profile(enrollment, values.pop("pkk_number", ""), now)
        CourseRequirementStatus.objects.update_or_create(
            enrollment=enrollment,
            defaults={**values, "candidate_profile": profile, "updated_by": manager},
        )
        CourseDocument.objects.filter(enrollment=enrollment).exclude(
            type__in=[document["type"] for document in DOCUMENT_SCENARIOS[enrollment_key]],
        ).delete()
        for document_data in DOCUMENT_SCENARIOS[enrollment_key]:
            set_demo_document(
                enrollment,
                document_data,
                verified_by=manager,
                verified_at=now,
            )
