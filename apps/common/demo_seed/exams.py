from datetime import timedelta

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from apps.schools.selectors.pass_rate import get_school_practical_exam_pass_rate

DEMO_WORD_NOTE_PREFIX = "Demo seed WORD practical attempt"


def create_attempts_for_school(*, school, enrollments, now, statuses):
    CourseExam.objects.filter(
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        result_note__startswith=DEMO_WORD_NOTE_PREFIX,
    ).delete()

    for index, status in enumerate(statuses):
        enrollment = enrollments[index % len(enrollments)]
        scheduled_at = (now - timedelta(days=120 - index * 3)).replace(
            second=0,
            microsecond=0,
        )
        if status == CourseExamStatus.SCHEDULED:
            scheduled_at = (now + timedelta(days=5 + index)).replace(
                second=0,
                microsecond=0,
            )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            scheduled_at=scheduled_at,
            practice_passed=(
                True
                if status == CourseExamStatus.PASSED
                else False
                if status == CourseExamStatus.FAILED
                else None
            ),
            result_note=f"{DEMO_WORD_NOTE_PREFIX} #{index + 1}",
        )

    school.pass_rate = get_school_practical_exam_pass_rate(school)
    school.save(update_fields=["pass_rate", "updated_at"])


def create_demo_practical_exams(
    *,
    student_auto_enrollment,
    student_vmax_enrollment,
    fresh_auto_enrollment,
    perfect_vmax_enrollment,
    auto_start,
    v_max,
    now,
):
    create_attempts_for_school(
        school=auto_start,
        enrollments=[student_auto_enrollment, fresh_auto_enrollment],
        now=now,
        statuses=(
            [CourseExamStatus.PASSED] * 19
            + [CourseExamStatus.FAILED] * 7
            + [CourseExamStatus.SCHEDULED] * 3
            + [CourseExamStatus.CANCELLED] * 2
        ),
    )
    create_attempts_for_school(
        school=v_max,
        enrollments=[student_vmax_enrollment, perfect_vmax_enrollment],
        now=now,
        statuses=(
            [CourseExamStatus.PASSED] * 27
            + [CourseExamStatus.FAILED] * 8
            + [CourseExamStatus.SCHEDULED] * 4
            + [CourseExamStatus.CANCELLED] * 3
        ),
    )
