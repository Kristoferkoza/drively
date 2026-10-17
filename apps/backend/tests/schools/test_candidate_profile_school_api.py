"""A school borrows the profile and gives it back (§ 8). The lookup is the authorisation:
without a running (active or suspended) course of that person, school and category it
is a 404, not a 403.
"""

from datetime import date

import pytest
from rest_framework import status

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseEnrollmentStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

ACTION_URL = "/api/v1/schools/memberships/{school}/candidate-profiles/{profile}/{action}/"


def _manager(school):
    user = create_user(f"pkk-manager-{school.uuid}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(user)


def _learner_with_course(school, category="B", status=CourseEnrollmentStatus.ACTIVE):
    student = create_user(f"pkk-student-{school.uuid}@example.com")
    create_enrollment(
        user=student,
        school=school,
        category=category,
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
    )
    return student


def _profile(user, category="B", **kwargs):
    defaults = {
        "pkk_number": "1234567890",
        "status": CandidateProfileStatus.AVAILABLE,
    }
    defaults.update(kwargs)
    return CandidateProfile.objects.create(user=user, category=category, **defaults)


@pytest.mark.django_db
def test_the_school_takes_the_profile_of_its_own_learner():
    school = create_school("OSK Pobiera")
    student = _learner_with_course(school)
    profile = _profile(student)

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_200_OK
    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.BLOCKED
    assert profile.blocked_by_school == school


@pytest.mark.django_db
def test_releasing_hands_the_profile_back():
    school = create_school("OSK Zwalnia")
    student = _learner_with_course(school)
    profile = _profile(
        student,
        status=CandidateProfileStatus.BLOCKED,
        blocked_by_school=school,
    )

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="release")
    )

    assert response.status_code == status.HTTP_200_OK
    profile.refresh_from_db()
    assert profile.status == CandidateProfileStatus.AVAILABLE
    assert profile.blocked_by_school is None
    assert profile.released_at is not None


@pytest.mark.django_db
def test_a_school_cannot_touch_a_category_it_does_not_teach():
    """Their learner, not their paperwork: another school runs the C course."""
    school = create_school("OSK Tylko B")
    student = _learner_with_course(school, category="B")
    profile = _profile(student, category="C")

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
def test_a_school_without_the_learner_sees_nothing():
    school = create_school("OSK Obca")
    other = create_school("OSK Wlasciwa")
    student = _learner_with_course(other)
    profile = _profile(student)

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
def test_a_suspended_course_still_lets_the_school_take_the_profile():
    school = create_school("OSK Zawieszony kurs")
    student = _learner_with_course(school, status=CourseEnrollmentStatus.SUSPENDED)
    profile = _profile(student)

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_200_OK
    profile.refresh_from_db()
    assert profile.blocked_by_school == school


@pytest.mark.django_db
def test_a_closed_course_no_longer_reaches_the_profile():
    school = create_school("OSK Zamkniety kurs")
    student = _learner_with_course(school, status=CourseEnrollmentStatus.INACTIVE)
    profile = _profile(student)

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
def test_two_running_courses_of_one_category_reach_the_profile_once():
    """Suspended on one course and active on another: the join must not find the profile twice."""
    school = create_school("OSK Dwa kursy")
    student = _learner_with_course(school, status=CourseEnrollmentStatus.SUSPENDED)
    create_enrollment(
        user=student,
        school=school,
        course_label="Doszkalanie",
        started_at=date(2026, 3, 2),
    )
    profile = _profile(student)

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_200_OK


@pytest.mark.django_db
def test_taking_a_profile_another_school_holds_is_refused():
    school = create_school("OSK Druga w kolejce")
    holder = create_school("OSK Trzyma")
    student = _learner_with_course(school)
    profile = _profile(
        student,
        status=CandidateProfileStatus.BLOCKED,
        blocked_by_school=holder,
    )

    response = _manager(school).post(
        ACTION_URL.format(school=school.uuid, profile=profile.uuid, action="block")
    )

    assert response.status_code == status.HTTP_409_CONFLICT
    profile.refresh_from_db()
    assert profile.blocked_by_school == holder
