"""The floor under a table with no school column: the owner, plus any school currently
training the person in that category. Each proof has a paired allowed path; PostgreSQL
only, since SQLite has no policies.
"""

from datetime import date

import pytest
from django.db import connection

from apps.common.db_scope import (
    enter_restricted_role,
    leave_restricted_role,
    set_current_school,
    set_current_user,
)
from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseEnrollment,
    CourseEnrollmentStatus,
)
from tests.helpers.schools import create_enrollment, create_school, create_user

pytestmark = [
    pytest.mark.django_db,
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="Row level security does not exist on the SQLite fast lane.",
    ),
]


class World:
    """One learner with two profiles, and a school that teaches only one of them.

    The second category is the point: the school's own learner still has
    paperwork it must not see.
    """

    def __init__(self):
        self.student = create_user("pkk-rls-student@example.com")
        self.school_b = create_school("OSK Kategoria B")
        self.other_school = create_school("OSK Obca")

        self.enrollment_b = create_enrollment(
            user=self.student,
            school=self.school_b,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )

        self.profile_b = CandidateProfile.objects.create(
            user=self.student,
            category="B",
            pkk_number="1111111111",
            status=CandidateProfileStatus.AVAILABLE,
        )
        # No course anywhere for this one: it is the learner's own business.
        self.profile_c = CandidateProfile.objects.create(
            user=self.student,
            category="C",
            pkk_number="2222222222",
            status=CandidateProfileStatus.AVAILABLE,
        )


@pytest.fixture
def world():
    return World()


@pytest.fixture
def restricted():
    enter_restricted_role()
    yield
    leave_restricted_role()


def test_without_a_scope_no_profile_is_readable(world, restricted):
    """Unscoped means empty, not everything."""
    assert CandidateProfile.objects.count() == 0


def test_the_owner_reads_every_profile_they_hold(world, restricted):
    set_current_user(world.student.pk)

    categories = set(CandidateProfile.objects.values_list("category", flat=True))
    assert categories == {"B", "C"}


def test_a_school_reads_the_profile_of_the_category_it_teaches(world, restricted):
    set_current_school(world.school_b.id)

    assert CandidateProfile.objects.filter(category="B").exists()


def test_a_school_cannot_read_a_category_it_does_not_teach(world, restricted):
    """The learner is theirs, the C profile is not: a competitor runs that one."""
    set_current_school(world.school_b.id)

    assert not CandidateProfile.objects.filter(category="C").exists()


def test_a_school_with_no_course_at_all_reads_nothing(world, restricted):
    set_current_school(world.other_school.id)

    assert CandidateProfile.objects.count() == 0


def test_a_closed_course_stops_giving_the_school_access(world, restricted):
    """Access follows the training, not the history of it."""
    # Scope first, then close the course: since 0109 the enrollment itself is
    # policied, so an update with nothing set matches no rows and the course
    # would stay open without saying so.
    set_current_school(world.school_b.id)
    CourseEnrollment.objects.filter(pk=world.enrollment_b.pk).update(
        status=CourseEnrollmentStatus.INACTIVE
    )

    assert CandidateProfile.objects.count() == 0


def test_a_suspended_course_still_gives_the_school_access(world, restricted):
    """A suspension pauses the training without ending it, so the paperwork stays reachable."""
    set_current_school(world.school_b.id)
    CourseEnrollment.objects.filter(pk=world.enrollment_b.pk).update(
        status=CourseEnrollmentStatus.SUSPENDED
    )

    assert set(CandidateProfile.objects.values_list("category", flat=True)) == {"B"}
    updated = CandidateProfile.objects.filter(pk=world.profile_b.pk).update(pkk_number="3333333333")
    assert updated == 1
