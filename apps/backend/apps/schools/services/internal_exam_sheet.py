"""The internal exam sheet §§ 13 and 20-21 want: what was examined and who signed.

A signature is a fact with a time rather than a checkbox, so it is not taken back here, and the examiner cannot sign before the exam has a result.
"""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseExamKind, CourseExamStatus


def _require_internal_exam(exam):
    if exam.kind != CourseExamKind.INTERNAL:
        raise DRFValidationError(
            {"detail": "Arkusz przebiegu dotyczy wyłącznie egzaminu wewnętrznego."},
            code="not_an_internal_exam",
        )


def sign_exam_sheet_as_examiner(exam, *, signed_by):
    _require_internal_exam(exam)
    if exam.status not in (CourseExamStatus.PASSED, CourseExamStatus.FAILED):
        raise DRFValidationError(
            {"detail": "Arkusz podpisuje się po zapisaniu wyniku egzaminu."},
            code="exam_result_missing",
        )
    if exam.examiner_id is None:
        raise DRFValidationError(
            {"detail": "Przypisz egzaminatora, zanim podpiszesz arkusz."},
            code="examiner_missing",
        )
    if exam.examiner_signed_at is not None:
        raise DRFValidationError(
            {"detail": "Arkusz został już podpisany przez egzaminatora."},
            code="already_signed_by_examiner",
        )

    exam.examiner_signed_at = timezone.now()
    exam.examiner_signed_by = signed_by
    exam.save(update_fields=["examiner_signed_at", "examiner_signed_by", "updated_at"])
    return exam


def sign_exam_sheet_as_student(exam):
    """The examined person confirms they were shown the sheet.

    After the examiner's signature only: an unclosed sheet is not that document.
    """
    _require_internal_exam(exam)
    if exam.examiner_signed_at is None:
        raise DRFValidationError(
            {"detail": "Kursant podpisuje arkusz po podpisie egzaminatora."},
            code="examiner_signature_missing",
        )
    if exam.student_signed_at is not None:
        raise DRFValidationError(
            {"detail": "Arkusz został już podpisany przez kursanta."},
            code="already_signed_by_student",
        )

    exam.student_signed_at = timezone.now()
    exam.save(update_fields=["student_signed_at", "updated_at"])
    return exam
