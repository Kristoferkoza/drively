"""The floor under enrollments and staff memberships (L26-SEC-09, slice 3/3).

Two tables, three parties, and one exception. An enrollment is reachable by the
school training the person and by the person; a membership is reachable by the
school employing someone, by that someone, and by a learner that school trains,
who has to be able to read the name of their own instructor.

The exception is the read that proves which school a request is in. It cannot
pass a policy it is the input to, so it runs outside the policies through
``scope_bootstrap``, and the last two tests are what keep that from being a hole
somebody widens later: it exposes the caller's own memberships, never anyone
else's.
"""

from datetime import date

import pytest
from django.db import ProgrammingError, connection, transaction

from apps.common.db_scope import (
    enter_restricted_role,
    leave_restricted_role,
    set_current_school,
    set_current_user,
)
from apps.schools.models import CourseEnrollment, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.common import get_active_staff_memberships
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = [
    pytest.mark.django_db,
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="Row level security does not exist on the SQLite fast lane.",
    ),
]


def _row_level_security_enabled(table: str) -> bool:
    with connection.cursor() as cursor:
        cursor.execute("SELECT relrowsecurity FROM pg_class WHERE relname = %s", [table])
        row = cursor.fetchone()
    return bool(row and row[0])


class World:
    """One learner enrolled in school A, and a school B that shares nobody."""

    def __init__(self):
        self.student = create_user("floor-student@example.com")
        self.instructor = create_user("floor-instructor@example.com")
        self.stranger = create_user("floor-stranger@example.com")

        self.school_a = create_school("OSK A")
        self.school_b = create_school("OSK B")

        self.membership_a = create_membership(
            self.instructor, self.school_a, INSTRUCTOR_WORK_PERMISSIONS
        )
        self.membership_b = create_membership(
            self.stranger, self.school_b, INSTRUCTOR_WORK_PERMISSIONS
        )

        self.enrollment_a = CourseEnrollment.objects.create(
            user=self.student,
            school=self.school_a,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )
        self.enrollment_b = CourseEnrollment.objects.create(
            user=self.stranger,
            school=self.school_b,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )


@pytest.fixture
def world():
    # Built as the owner, outside the restricted role, so both schools exist to
    # be told apart.
    return World()


@pytest.fixture
def restricted():
    enter_restricted_role()
    yield
    leave_restricted_role()


def test_both_tables_have_row_level_security_enabled():
    assert _row_level_security_enabled("schools_courseenrollment")
    assert _row_level_security_enabled("schools_schoolstaffmembership")


def test_nothing_is_readable_without_a_scope(world, restricted):
    assert CourseEnrollment.objects.count() == 0
    assert SchoolStaffMembership.objects.count() == 0


def test_an_enrollment_query_cannot_leak_another_school(world, restricted):
    set_current_school(world.school_a.id)

    assert list(CourseEnrollment.objects.values_list("id", flat=True)) == [world.enrollment_a.id]


def test_a_learner_reads_their_own_enrollment_without_a_school(world, restricted):
    """A student is enrolled across schools, so their side is scoped by account."""
    set_current_user(world.student.pk)

    assert list(CourseEnrollment.objects.values_list("id", flat=True)) == [world.enrollment_a.id]


def test_an_enrollment_cannot_be_written_into_another_school(world, restricted):
    set_current_school(world.school_a.id)

    with pytest.raises(ProgrammingError), transaction.atomic():
        CourseEnrollment.objects.create(
            user=world.student,
            school=world.school_b,
            category="B",
            course_label="Podrzucony",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
        )


def test_an_enrollment_is_writable_into_the_current_school(world, restricted):
    """The floor must not block the path it exists to protect."""
    set_current_school(world.school_a.id)

    enrollment = CourseEnrollment.objects.create(
        user=world.student,
        school=world.school_a,
        category="C",
        course_label="Drugi kurs",
        status="ACTIVE",
        started_at=date(2026, 2, 1),
    )

    assert enrollment.pk is not None


def test_a_staff_query_cannot_leak_another_school(world, restricted):
    set_current_school(world.school_a.id)

    assert list(SchoolStaffMembership.objects.values_list("id", flat=True)) == [
        world.membership_a.id
    ]


def test_a_learner_reads_the_staff_of_the_school_training_them(world, restricted):
    """Otherwise the course list renders with no instructor on it, silently."""
    set_current_user(world.student.pk)

    assert list(SchoolStaffMembership.objects.values_list("id", flat=True)) == [
        world.membership_a.id
    ]


def test_the_scope_bootstrap_reads_the_callers_own_memberships(world, restricted):
    """The one read outside the policies, and the reason the panel still opens.

    Nothing is set at this point - that is the whole problem it solves - so
    under the policy this would answer with nothing and no staff member would
    ever reach a school.
    """
    memberships = get_active_staff_memberships(world.instructor)

    assert [membership.id for membership in memberships] == [world.membership_a.id]


def test_the_scope_bootstrap_exposes_nobody_elses_membership(world, restricted):
    """The exception is narrow because of what it reads, not because of a promise.

    It filters on the caller's own account, so the row it can return is the
    caller's employment and there is no argument that reaches further.
    """
    assert get_active_staff_memberships(world.student) == []


def test_the_role_is_back_after_the_bootstrap(world, restricted):
    """Leaving the exception open would undo every policy for the rest of the
    request, which is the failure mode worth a test of its own."""
    get_active_staff_memberships(world.instructor)

    assert CourseEnrollment.objects.count() == 0
