"""QA-04. A record created today carries the branch it belongs to.

The column and the scope machinery already existed. What did not was anyone
filling the column outside a migration and the seed, so every lesson and every
imported learner created after the backfill was born with ``branch = NULL`` and
therefore invisible to an office member scoped to a branch. These tests exercise
the creation paths themselves rather than the scope helper, which
``test_branch_scope.py`` already covers.
"""

from datetime import date, timedelta

import pytest

from apps.schools.models import (
    Branch,
    DrivingLesson,
    SchoolStaffMembership,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.selectors.branch_scope import apply_branch_scope
from apps.schools.services.branches import ensure_default_branch
from apps.schools.services.lesson_mutations import create_school_driving_lesson
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _school_with_two_branches():
    school = create_school("OSK Dwa Oddziały")
    create_weekly_availability(school)
    return (
        school,
        ensure_default_branch(school),
        Branch.objects.create(school=school, name="Podgórze"),
    )


def _instructor_in(school, branch, email):
    instructor = SchoolStaffMembership.objects.create(
        user=create_user(email, first_name="Adam", last_name="Instruktor"),
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    instructor.branches.set([branch])
    create_weekly_availability(school, instructor)
    return instructor


def _office_scoped_to(school, branch, email):
    membership = create_membership(
        create_user(email),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.set([branch])
    return membership


def _enrollment(school, email="branch-student@example.com"):
    return create_enrollment(
        user=create_user(email, first_name="Lena", last_name="Kursantka"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=0,
        practice_required=30,
    )


def _schedule(office, enrollment, instructor, vehicle):
    starts_at = get_next_available_lesson_start()
    return create_school_driving_lesson(
        membership=office,
        data={
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            # Datetimes, not ISO strings: the API layer parses those before it
            # reaches this service, and the service subtracts them directly.
            "startsAt": starts_at,
            "endsAt": starts_at + timedelta(minutes=90),
        },
    )


def test_a_scheduled_lesson_reaches_only_the_branch_that_runs_it():
    school, default_branch, other_branch = _school_with_two_branches()
    instructor = _instructor_in(school, other_branch, "other-branch@example.com")
    # The office member scheduling it sits in the default branch; the lesson
    # belongs where it is driven, which is the instructor's branch.
    office = _office_scoped_to(school, default_branch, "office@example.com")

    lesson = _schedule(
        office,
        _enrollment(school),
        instructor,
        # Filed in the office's branch: the fleet it books from is its own.
        create_vehicle(school, get_category("B"), branch=default_branch),
    )

    assert lesson.branch_id == other_branch.id

    # The wrong-state half the row asks for. Before this change the lesson was
    # created with no branch at all, so it fell out of every branch-scoped
    # queryset, including the one branch that actually has to run it.
    visible_here = apply_branch_scope(DrivingLesson.objects.filter(school=school), office)
    assert lesson not in visible_here

    their_office = _office_scoped_to(school, other_branch, "their-office@example.com")
    visible_there = apply_branch_scope(DrivingLesson.objects.filter(school=school), their_office)
    assert lesson in visible_there
