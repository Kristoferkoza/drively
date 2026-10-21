from datetime import timedelta

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseClosureReason,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseRequirementStatus,
)

from .background.constants import BACKGROUND_STUDENT_EMAIL_PREFIX
from .enrollments import close_demo_enrollment

# Each persona in one place: the training ticks, the office note and the
# documents, whose rows are the only record of what was delivered.
DEMO_PERSONAS = {
    "student_b": {
        "theory_completed": False,
        "theory_passed_in_word": False,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": False,
        "internal_practical_exam_passed": False,
        "notes": "Kursant ma komplet dokumentów, ale musi dokończyć teorię i jazdy.",
        "documents": (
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
        ),
    },
    "student_a": {
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": False,
        "notes": "Kurs przerwany po części teoretycznej, kursant zrezygnował z jazd.",
        "documents": (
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
    },
    "enrolled_b": {
        "theory_completed": False,
        "theory_passed_in_word": False,
        "first_aid_completed": False,
        "internal_exam_required": True,
        "internal_theory_exam_passed": False,
        "internal_practical_exam_passed": False,
        "notes": "Nowy kursant przed pierwszym spotkaniem organizacyjnym.",
        "documents": (
            {
                "type": CourseDocumentType.PKK,
                "status": CourseDocumentStatus.RECEIVED,
                "note": "Kursant przyniósł profil PKK, biuro sprawdza dokument.",
            },
            {
                "type": CourseDocumentType.MEDICAL_CERTIFICATE,
                "status": CourseDocumentStatus.MISSING,
                "note": "Orzeczenie lekarskie będzie wymagane przed rozpoczęciem jazd.",
            },
        ),
    },
    "paperwork_b": {
        "theory_completed": False,
        "theory_passed_in_word": False,
        "first_aid_completed": False,
        "internal_exam_required": True,
        "internal_theory_exam_passed": False,
        "internal_practical_exam_passed": False,
        "notes": "Kursant zatrzymany na formalnościach: PKK i orzeczenie wymagają poprawy.",
        "documents": (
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
    },
    "exam_ready_b": {
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Kursant gotowy do praktycznego egzaminu WORD.",
        "documents": (
            {
                "type": CourseDocumentType.PKK,
                "status": CourseDocumentStatus.ACCEPTED,
                "number": "93612512320007600004",
                "note": "PKK gotowe do zapisu na termin w WORD.",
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
    },
    "failed_exam_b": {
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": (
            "Po niezdanym egzaminie praktycznym WORD, zaplanowano pakiet jazd doszkalających."
        ),
        "documents": (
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
    },
    "passed_b": {
        "theory_completed": True,
        "theory_passed_in_word": True,
        "first_aid_completed": True,
        "internal_exam_required": True,
        "internal_theory_exam_passed": True,
        "internal_practical_exam_passed": True,
        "notes": "Kurs zakończony po zdanym egzaminie praktycznym.",
        "documents": (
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
    },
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


def _demo_candidate_profile(enrollment, documents, now, *, presentation: bool):
    """A profile for the learner and category, when their PKK document carries a number.

    The number belongs to the person rather than the course, so the requirement status only points at it.
    """
    pkk_number = next(
        (
            document.get("number", "")
            for document in documents
            if document["type"] == CourseDocumentType.PKK
        ),
        "",
    )
    if not pkk_number:
        return None

    defaults = {
        "status": CandidateProfileStatus.BLOCKED,
        "blocked_by_school": enrollment.school,
        "blocked_at": now,
    }
    # The training register prints the number from the profile, not the document.
    if presentation:
        defaults["pkk_number"] = pkk_number
    profile, _ = CandidateProfile.objects.update_or_create(
        user=enrollment.user,
        category=enrollment.category,
        defaults=defaults,
    )
    return profile


def create_demo_readiness(*, enrollments, manager, now, presentation=False):
    for enrollment_key, persona in DEMO_PERSONAS.items():
        enrollment = enrollments[enrollment_key]
        values = dict(persona)
        documents = values.pop("documents")
        profile = _demo_candidate_profile(enrollment, documents, now, presentation=presentation)
        CourseRequirementStatus.objects.update_or_create(
            enrollment=enrollment,
            defaults={**values, "candidate_profile": profile, "updated_by": manager},
        )
        # The course closed before its profile existed, so the register's frozen copy is written here.
        if presentation and profile is not None and enrollment.closed_at is not None:
            enrollment.closed_pkk_number = profile.pkk_number
            enrollment.save(update_fields=["closed_pkk_number"])
        CourseDocument.objects.filter(enrollment=enrollment).exclude(
            type__in=[document["type"] for document in documents],
        ).delete()
        for document_data in documents:
            set_demo_document(
                enrollment,
                document_data,
                verified_by=manager,
                verified_at=now,
            )


def accept_background_formalities(*, school, verified_by, now):
    """A learner of the background who already drives has the PKK and the medical certificate accepted.

    Only a presentation asks for it: the law blocks driving on those two, so a learner with lessons stuck in "Formalności" reads as a school that drives people illegally.
    """
    enrollments = (
        CourseEnrollment.objects.filter(
            school=school,
            user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX,
            driving_lessons__isnull=False,
        )
        .distinct()
        .order_by("user__email")
    )
    for index, enrollment in enumerate(enrollments):
        documents = (
            {
                "type": CourseDocumentType.PKK,
                "status": CourseDocumentStatus.ACCEPTED,
                "number": f"9361251232{index + 1:010d}",
            },
            {
                "type": CourseDocumentType.MEDICAL_CERTIFICATE,
                "status": CourseDocumentStatus.ACCEPTED,
            },
        )
        for document_data in documents:
            set_demo_document(enrollment, document_data, verified_by=verified_by, verified_at=now)
        profile = _demo_candidate_profile(enrollment, documents, now, presentation=True)
        CourseRequirementStatus.objects.update_or_create(
            enrollment=enrollment,
            defaults={"candidate_profile": profile, "updated_by": verified_by},
        )
        # "Zakończony" with no closure is a course the register cannot print, so an
        # ended plan closes the way the panel closes one, PKK frozen with it.
        if enrollment.status == CourseEnrollmentStatus.INACTIVE and enrollment.closed_at is None:
            completed = enrollment.practice_done >= enrollment.practice_required
            close_demo_enrollment(
                enrollment,
                reason=(
                    CourseClosureReason.COMPLETED if completed else CourseClosureReason.INTERRUPTED
                ),
                closed_at=min(now, (enrollment.last_lesson_at or now) + timedelta(days=1)),
                note="Szkolenie ukończone." if completed else "Kursant przerwał szkolenie.",
            )
            enrollment.closed_pkk_number = profile.pkk_number
            enrollment.save(update_fields=["closed_pkk_number"])
