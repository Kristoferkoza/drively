"""A passed state exam ends the profile's life.

Art. 10c of the act has the examiner's result flowing into the profile, and the
office issues the document and archives it. Without this the ARCHIVED state
would be unreachable, and the unique constraint would stop anyone who passed a
category from ever opening a profile for it again.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from tests.helpers.schools import create_school, create_user


def _course(category="B"):
    school = create_school(f"OSK Egzamin {category}")
    student = create_user(f"pkk-exam-{category}@example.com")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category=category,
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    profile = CandidateProfile.objects.create(
        user=student,
        category=category,
        pkk_number="1234567890",
        status=CandidateProfileStatus.AVAILABLE,
    )
    return enrollment, profile


def _exam(enrollment, *, kind, exam_type, status):
    return CourseExam.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        kind=kind,
        type=exam_type,
        status=status,
    )


@pytest.mark.django_db
def test_passing_the_state_practical_exam_archives_the_profile():
    enrollment, profile = _course("B")

    _exam(
        enrollment,
        kind=CourseExamKind.STATE,
        exam_type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    )

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.ARCHIVED
    assert profile.blocked_by_school is None


@pytest.mark.django_db
def test_an_internal_exam_leaves_the_profile_alone():
    """The school's own exam is not the state's, and closes nothing."""
    enrollment, profile = _course("A1")

    _exam(
        enrollment,
        kind=CourseExamKind.INTERNAL,
        exam_type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    )

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE


@pytest.mark.django_db
def test_a_state_theory_exam_leaves_the_profile_alone():
    """Theory is a step, not the end: the practical exam closes the case."""
    enrollment, profile = _course("C")

    _exam(
        enrollment,
        kind=CourseExamKind.STATE,
        exam_type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
    )

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE


@pytest.mark.django_db
def test_a_failed_state_exam_leaves_the_profile_alone():
    enrollment, profile = _course("D")

    _exam(
        enrollment,
        kind=CourseExamKind.STATE,
        exam_type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
    )

    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE


@pytest.mark.django_db
def test_a_course_without_a_profile_does_not_break_the_exam():
    """Not every course has a profile recorded, and passing must still work."""
    school = create_school("OSK Bez profilu")
    student = create_user("pkk-exam-noprofile@example.com")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    exam = _exam(
        enrollment,
        kind=CourseExamKind.STATE,
        exam_type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
    )

    assert exam.pk is not None
