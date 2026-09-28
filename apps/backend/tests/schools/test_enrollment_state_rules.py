"""Having an instructor and having completed the practice are read from one definition wherever a course is judged."""

from datetime import date
from decimal import Decimal

import pytest

from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.enrollment_state import has_instructor
from apps.schools.serializers.student_risks import build_school_student_risks
from apps.schools.serializers.student_wait_estimates import (
    build_school_student_wait_estimate,
    build_school_student_wait_estimates,
)
from apps.schools.services.completion_certificates import evaluate_completion_eligibility
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def test_a_course_with_only_a_written_instructor_name_counts_as_having_one():
    school = create_school()
    preferred = create_membership(
        create_user("instruktor-preferowany@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    course = create_enrollment(
        user=create_user("kursant-z-nazwiskiem@example.com"),
        school=school,
        started_at=date(2026, 1, 10),
        instructor_name="Jan Kowalski",
        preferred_instructor=preferred,
    )

    assert has_instructor(course)
    assert build_school_student_wait_estimate(course).level == "ASSIGNED"
    assert build_school_student_wait_estimates([course])[course.id].level == "ASSIGNED"
    codes = {risk["code"] for risk in build_school_student_risks(course)}
    assert "MISSING_INSTRUCTOR_ASSIGNMENT" not in codes
    assert "WAITING_FOR_PREFERRED_INSTRUCTOR" not in codes
    assert "FIRST_LESSON_NOT_SCHEDULED" in codes


@pytest.mark.parametrize(
    ("practice_done", "completed"),
    [(Decimal("30.00"), True), (Decimal("29.99"), False)],
    ids=["exactly-the-required-hours", "a-hundredth-short"],
)
def test_the_certificate_counts_practice_complete_exactly_at_the_required_hours(
    practice_done, completed
):
    course = create_enrollment(
        user=create_user("kursant-na-granicy@example.com"),
        school=create_school(),
        started_at=date(2026, 1, 10),
        practice_done=practice_done,
        practice_required=Decimal("30.00"),
    )

    assert evaluate_completion_eligibility(course)["checks"]["practice_completed"] is completed
