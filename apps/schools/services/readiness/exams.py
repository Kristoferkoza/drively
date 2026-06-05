from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)

from .requirements import get_or_create_requirement_status


def get_exam_display_label(exam):
    kind_label = "wewnętrzny" if exam.kind == CourseExamKind.INTERNAL else "WORD"
    type_label = "teoretyczny" if exam.type == CourseExamType.THEORY else "praktyczny"
    return f"Egzamin {kind_label} {type_label}"


def sync_readiness_from_exams(enrollment, *, updated_by):
    requirement_status = get_or_create_requirement_status(enrollment)
    exams = CourseExam.objects.filter(enrollment=enrollment)

    requirement_status.internal_theory_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.internal_practical_exam_passed = exams.filter(
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.theory_passed_in_word = exams.filter(
        kind=CourseExamKind.STATE,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    ).exists()
    requirement_status.updated_by = updated_by
    requirement_status.save(
        update_fields=[
            "internal_theory_exam_passed",
            "internal_practical_exam_passed",
            "theory_passed_in_word",
            "updated_by",
            "updated_at",
        ]
    )
    return requirement_status


def sync_readiness_from_exam(exam, *, updated_by=None):
    reviewer = updated_by if updated_by is not None else exam.updated_by
    return sync_readiness_from_exams(exam.enrollment, updated_by=reviewer)
