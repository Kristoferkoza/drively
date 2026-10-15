"""The end-of-course document package: what we hand over and what is missing.

In the domain rather than the panel, because every document carries its own permission and its own inclusion rule, and one that cannot be issued yet says why: "nothing here" and "not yet earned" are different answers.
"""

from ..capabilities import has_capability
from ..models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    TheoryAttendance,
    TrainingCompletionCertificate,
)
from ..selectors.course_settlement import get_course_settlement
from ..selectors.theory import THEORY_COUNTER_SOURCE_SENTENCE
from .candidate_profile import course_pkk
from .lesson_documentation.card import evaluate_enrollment_documentation
from .lesson_documentation.completeness import CompletenessStatus


def _pkk_returned_at(enrollment):
    """When the profile came back, or ``None``; a closed course reads the date it froze."""
    return course_pkk(enrollment).returned_at


def _document(key, title, *, available, reason="", route=""):
    return {
        "key": key,
        "title": title,
        "available": available,
        "reason": reason,
        "route": route,
    }


def build_completion_package(enrollment, membership) -> dict:
    documents = []

    certificate = TrainingCompletionCertificate.objects.filter(enrollment=enrollment).first()
    documents.append(
        _document(
            "completionCertificate",
            "Zaświadczenie o ukończeniu szkolenia",
            available=certificate is not None,
            reason=(
                ""
                if certificate
                else "Zaświadczenie nie zostało jeszcze wydane przez kierownika szkoły."
            ),
            route="zaswiadczenie",
        )
    )

    has_theory = TheoryAttendance.objects.filter(enrollment=enrollment).exists()
    documents.append(
        _document(
            "theorySchedule",
            "Harmonogram zajęć teoretycznych",
            available=has_theory,
            reason="" if has_theory else THEORY_COUNTER_SOURCE_SENTENCE,
            route="harmonogram-teorii",
        )
    )

    # the profile has to go back to the starostwo once training
    # ends. It is not a document the product prints, it is a thing the office
    # physically returns, and the package is where that is remembered.
    returned_at = _pkk_returned_at(enrollment)
    documents.append(
        _document(
            "pkkReturn",
            "Zwrot profilu PKK do starostwa",
            available=returned_at is not None,
            reason=(
                ""
                if returned_at
                else "Profil nie został jeszcze zwrócony po zakończeniu szkolenia."
            ),
            route="formalnosci",
        )
    )

    if has_capability(membership, "students:manage"):
        documents.append(
            _document(
                "contract",
                "Umowa o szkolenie",
                available=True,
                route="umowa",
            )
        )

    if has_capability(membership, "documents:view"):
        # Until it is complete the card prints as a draft, which is nothing to hand over.
        documented = (
            evaluate_enrollment_documentation(enrollment).status == CompletenessStatus.READY
        )
        documents.append(
            _document(
                "trainingRecord",
                "Karta przeprowadzonych zajęć",
                available=documented,
                reason=(
                    ""
                    if documented
                    else "Dokumentacja szkolenia ma jeszcze braki, ich lista jest w zakładce Jazdy."
                ),
                route="dokumentacja/wydruk",
            )
        )

    if has_capability(membership, "exams:view"):
        # The sheet belongs to one exam, so the route needs its uuid. Emitting
        # the bare "egzamin" segment sent the office to a page that does not
        # exist: a 404 from a button the product itself had just offered.
        internal_exams = CourseExam.objects.filter(
            enrollment=enrollment, kind=CourseExamKind.INTERNAL
        )
        # Only a sheet with a result is issued, and a later attempt still scheduled or
        # cancelled does not take back a result already recorded.
        internal_exam = (
            internal_exams.filter(status__in=(CourseExamStatus.PASSED, CourseExamStatus.FAILED))
            .order_by("-scheduled_at", "-id")
            .first()
        )
        if internal_exam:
            exam_reason = ""
        elif internal_exams.exists():
            exam_reason = "Egzamin wewnętrzny nie ma jeszcze wyniku."
        else:
            exam_reason = "Kursant nie ma jeszcze zaplanowanego egzaminu wewnętrznego."
        documents.append(
            _document(
                "internalExam",
                "Arkusz egzaminu wewnętrznego",
                available=internal_exam is not None,
                reason=exam_reason,
                route=(f"egzamin/{internal_exam.uuid}" if internal_exam else ""),
            )
        )

    # Money is the one thing the spec names outright: whoever only keeps lesson
    # records has no business seeing what the student paid.
    if has_capability(membership, "finances:view"):
        # The course's settlement, as the instalment and finance views read it: a deposit and
        # the price not yet scheduled count too.
        outstanding = get_course_settlement(enrollment)["remaining"]
        documents.append(
            _document(
                "settlement",
                "Rozliczenie kursanta",
                available=True,
                reason=(f"Do rozliczenia pozostało {outstanding} zł." if outstanding else ""),
                route="formalnosci",
            )
        )

    return {
        "closedAt": enrollment.closed_at,
        "isClosed": enrollment.closed_at is not None,
        "documents": documents,
        "readyCount": sum(1 for item in documents if item["available"]),
        "totalCount": len(documents),
    }
