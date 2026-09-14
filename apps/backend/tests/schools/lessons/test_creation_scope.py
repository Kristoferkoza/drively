"""Booking an instructor is not the same as adding hours to their week.

A lesson belongs where it is driven, so the office of one branch may schedule
with an instructor of another: `test_branch_on_create` pins that, and the lesson
lands in the instructor's branch. What that does not carry is the right to
extend that instructor's schedule. `extendAvailability` writes an availability
exception onto their week, and a member scoped elsewhere used to be able to do
it because the instructor was looked up by school alone.
"""

from datetime import datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import Branch, InstructorAvailabilitySlot
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.lesson_mutations import create_school_driving_lesson
from tests.helpers.schools import (
    create_membership,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
)

pytestmark = pytest.mark.django_db


def _next_weekday_at(hour):
    target = timezone.localdate() + timedelta(days=2)
    while target.weekday() > 4:
        target += timedelta(days=1)
    return timezone.make_aware(datetime.combine(target, time(hour, 0)))


def _payload(instructor, vehicle, enrollment, starts_at, **extra):
    return {
        "enrollmentUuid": enrollment.uuid,
        "instructorUuid": instructor.user.uuid,
        "vehicleUuid": vehicle.uuid,
        "category": "B",
        "startsAt": starts_at,
        "endsAt": starts_at + timedelta(minutes=90),
        **extra,
    }


@pytest.fixture()
def other_branch(school):
    return Branch.objects.create(school=school, name="Mokotów", is_default=False)


@pytest.fixture()
def own_branch(school):
    return Branch.objects.create(school=school, name="Wola", is_default=False)


@pytest.fixture()
def branch_office(school, own_branch):
    """An office member posted to a branch the other instructor is not in."""

    membership = create_membership(
        create_user("branch-office@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.add(own_branch)
    return membership


@pytest.fixture()
def vehicle(school, own_branch):
    """A car of the office's own branch: the fleet it books from is its own."""

    return create_vehicle(school, get_category("B"), branch=own_branch)


@pytest.fixture()
def other_branch_instructor(school, other_branch):
    membership = create_membership(
        create_user("other-branch-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.add(other_branch)
    create_weekly_availability(school, membership)
    return membership


def test_the_office_still_books_an_instructor_of_another_branch(
    branch_office, other_branch_instructor, vehicle, enrollment
):
    """Inside the hours that instructor already published, nothing changes."""

    lesson = create_school_driving_lesson(
        membership=branch_office,
        data=_payload(other_branch_instructor, vehicle, enrollment, _next_weekday_at(10)),
    )

    assert lesson.instructor_id == other_branch_instructor.id


def test_it_cannot_extend_the_week_of_an_instructor_it_does_not_reach(
    branch_office, other_branch_instructor, vehicle, enrollment
):
    """The write is the part reach decides, so the refusal is the ordinary one."""

    starts_at = _next_weekday_at(22)

    with pytest.raises(ValidationError) as refusal:
        create_school_driving_lesson(
            membership=branch_office,
            data=_payload(
                other_branch_instructor,
                vehicle,
                enrollment,
                starts_at,
                extendAvailability=True,
            ),
        )

    assert "outside_instructor_availability" in str(refusal.value)
    assert not InstructorAvailabilitySlot.objects.filter(
        instructor=other_branch_instructor,
        date=timezone.localtime(starts_at).date(),
    ).exists()


def test_their_own_office_may_extend_it(school, other_branch, other_branch_instructor, enrollment):
    """The rule is reach, not a ban: the branch that runs them still can."""

    their_office = create_membership(
        create_user("their-office@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    their_office.branches.add(other_branch)
    starts_at = _next_weekday_at(22)

    create_school_driving_lesson(
        membership=their_office,
        data=_payload(
            other_branch_instructor,
            create_vehicle(school, get_category("B"), branch=other_branch),
            enrollment,
            starts_at,
            extendAvailability=True,
        ),
    )

    assert InstructorAvailabilitySlot.objects.filter(
        instructor=other_branch_instructor,
        date=timezone.localtime(starts_at).date(),
        is_available=True,
    ).exists()
