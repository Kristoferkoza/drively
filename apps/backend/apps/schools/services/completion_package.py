"""The end-of-course document package (L26-DOC-06).

One place to answer "what do we hand this student, and what is still missing".
The package does not generate anything new, every document in it already exists
(L26-DOC-03, L26-DOC-07, L26-TEO-03, L26-EGZ-02). What was missing was the
single point where the office sees them together at the moment a course ends.

Two rules the spec is explicit about, and they are the reason this lives in the
domain rather than in the panel:

* every document carries its own permission, the package must not reveal
  financial data to someone whose access is limited to lesson records,
* every document carries its own inclusion rule, and a document that cannot be
  issued yet says *why* rather than silently disappearing. "Nothing here" and
  "not yet earned" are different answers.
"""

from ..capabilities import has_capability
from ..models import (
    CourseExam,
    CourseExamKind,
    CourseInstallment,
    TheoryAttendance,
    TrainingCompletionCertificate,
)
from .candidate_profile import read_for as read_candidate_profile


def _pkk_returned_at(enrollment):
    """When the profile came back, or ``None``. Read from the profile that owns it.

    A profile out of the reader's RLS scope answers `DoesNotExist`, not a
    missing attribute (QA-DESIGN-022): the unguarded descriptor read that
    idiom implies had already 500'd the whole package on one course out of 97.
    """
    requirements = getattr(enrollment, "requirement_status", None)
    profile = read_candidate_profile(requirements)
    return profile.released_at if profile else None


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
            reason="" if has_theory else "Kursant nie ma odnotowanych zajęć teoretycznych.",
            route="harmonogram-teorii",
        )
    )

    # L26-FRM-02: the profile has to go back to the starostwo once training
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
        documents.append(
            _document(
                "trainingRecord",
                "Karta przeprowadzonych zajęć",
                available=True,
                route="dokumentacja/wydruk",
            )
        )

    if has_capability(membership, "exams:view"):
        # The sheet belongs to one exam, so the route needs its uuid. Emitting
        # the bare "egzamin" segment sent the office to a page that does not
        # exist: a 404 from a button the product itself had just offered.
        internal_exam = (
            CourseExam.objects.filter(enrollment=enrollment, kind=CourseExamKind.INTERNAL)
            .order_by("-scheduled_at", "-id")
            .first()
        )
        documents.append(
            _document(
                "internalExam",
                "Arkusz egzaminu wewnętrznego",
                available=internal_exam is not None,
                reason=(
                    ""
                    if internal_exam
                    else "Kursant nie ma jeszcze zaplanowanego egzaminu wewnętrznego."
                ),
                route=(f"egzamin/{internal_exam.uuid}" if internal_exam else ""),
            )
        )

    # Money is the one thing the spec names outright: whoever only keeps lesson
    # records has no business seeing what the student paid.
    if has_capability(membership, "finances:view"):
        installments = CourseInstallment.objects.filter(enrollment=enrollment)
        outstanding = sum(item.amount for item in installments if item.paid_at is None)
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
