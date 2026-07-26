"""The internal exam sheet (L26-EGZ-02).

§§ 13 and 20-21 of the training regulation want the internal exam recorded as a
sheet: what was examined, how it went, and the signatures of the examiner and
of the person examined. Until now the exam existed as a flag and a score.

A signature is a fact with a time, not a checkbox: once given it is not taken
back through this path, and the sheet cannot be signed by the examiner before
the exam has a result — a signature under an empty result says nothing.
"""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseExamKind, CourseExamStatus


def _require_internal_exam(exam):
    if exam.kind != CourseExamKind.INTERNAL:
        raise DRFValidationError(
            {"detail": "Arkusz przebiegu dotyczy wyłącznie egzaminu wewnętrznego."}
        )


def sign_exam_sheet_as_examiner(exam, *, signed_by):
    _require_internal_exam(exam)
    if exam.status not in (CourseExamStatus.PASSED, CourseExamStatus.FAILED):
        raise DRFValidationError({"detail": "Arkusz podpisuje się po zapisaniu wyniku egzaminu."})
    if exam.examiner_signed_at is not None:
        raise DRFValidationError({"detail": "Arkusz został już podpisany przez egzaminatora."})

    exam.examiner_signed_at = timezone.now()
    exam.examiner_signed_by = signed_by
    exam.save(update_fields=["examiner_signed_at", "examiner_signed_by", "updated_at"])
    return exam


def sign_exam_sheet_as_student(exam):
    """The examined person confirms they were shown the sheet.

    Recorded only after the examiner's signature: a sheet the examiner has not
    closed is not the document the student is confirming.
    """
    _require_internal_exam(exam)
    if exam.examiner_signed_at is None:
        raise DRFValidationError({"detail": "Kursant podpisuje arkusz po podpisie egzaminatora."})
    if exam.student_signed_at is not None:
        raise DRFValidationError({"detail": "Arkusz został już podpisany przez kursanta."})

    exam.student_signed_at = timezone.now()
    exam.save(update_fields=["student_signed_at", "updated_at"])
    return exam
