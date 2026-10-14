"""A collision the reader cannot open is a collision without a name: the school-level
preview reads every branch, and ``canManageAvailability`` is held by branch-scoped members.
"""

from datetime import datetime, time, timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from apps.schools.models import Branch, SchoolStaffDataScope, SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.availability_conflicts import (
    OUT_OF_REACH_STUDENT,
    OUT_OF_REACH_STUDENT_NAME,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_lesson_fixture, create_membership, create_user

pytestmark = pytest.mark.django_db

EMPTY_WEEK = {
    day: {"enabled": False, "ranges": []}
    for day in (
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
        "SUNDAY",
    )
}


def _preview(membership, school):
    url = reverse("school-availability-preview", kwargs={"school_uuid": school.uuid})
    return authenticated_client(membership.user).post(
        url,
        {"weeklyAvailability": EMPTY_WEEK, "dateExceptions": []},
        format="json",
    )


def _reader(school, scope, *, branch=None):
    membership = create_membership(
        create_user(f"availability-{scope.lower()}@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=scope,
    )
    if branch is not None:
        membership.branches.add(branch)
    return membership


def _next_weekday_at(hour):
    # The fixture gives the instructor Monday-Friday hours only, so a lesson on a
    # weekend loses nothing when the week is emptied and the preview finds no clash.
    day = timezone.localdate() + timedelta(days=1)
    while day.weekday() >= 5:
        day += timedelta(days=1)
    return timezone.make_aware(datetime.combine(day, time(hour, 0)))


@pytest.fixture
def school_with_one_lesson():
    """One school, one branch, one future lesson taught by somebody else."""

    fixture = create_lesson_fixture(starts_at=_next_weekday_at(10))
    lesson = fixture[-1]
    school = fixture[2]
    branch = Branch.objects.create(school=school, name="Mokotów", is_default=False)
    lesson.branch = branch
    lesson.save(update_fields=["branch"])
    return school, branch, lesson


def test_a_school_wide_reader_still_sees_the_learner(school_with_one_lesson):
    school, _branch, lesson = school_with_one_lesson
    reader = _reader(school, SchoolStaffDataScope.SCHOOL)

    response = _preview(reader, school)

    assert response.status_code == 200
    [conflict] = response.data["conflictingLessons"]
    assert conflict["uuid"] == str(lesson.uuid)
    assert conflict["studentName"] == "Lena Kursantka"
    assert "Lena" in conflict["summary"]


@pytest.mark.parametrize(
    "scope",
    [SchoolStaffDataScope.BRANCHES, SchoolStaffDataScope.OWN],
)
def test_a_narrower_reader_counts_the_collision_without_the_name(school_with_one_lesson, scope):
    """The count is the answer they need; the name is not theirs to read."""

    school, _branch, lesson = school_with_one_lesson
    reader = _reader(school, scope)

    response = _preview(reader, school)

    assert response.status_code == 200
    assert response.data["conflictingLessonsCount"] == 1
    [conflict] = response.data["conflictingLessons"]
    assert conflict["uuid"] == str(lesson.uuid)
    assert conflict["studentName"] == OUT_OF_REACH_STUDENT_NAME
    assert "Lena" not in conflict["summary"]
    assert "Kursantka" not in conflict["summary"]


def test_a_branch_reader_sees_the_learner_of_their_own_branch(school_with_one_lesson):
    """The rule is reach, not a blanket refusal: their own branch still reads."""

    school, branch, lesson = school_with_one_lesson
    reader = _reader(school, SchoolStaffDataScope.BRANCHES, branch=branch)
    SchoolStaffMembership.objects.filter(pk=lesson.instructor_id).first().branches.add(branch)

    response = _preview(reader, school)

    assert response.status_code == 200
    [conflict] = response.data["conflictingLessons"]
    assert conflict["studentName"] == "Lena Kursantka"


def test_the_save_refuses_without_naming_a_learner_out_of_reach(school_with_one_lesson):
    """The same read feeds the error text, so it needs the same rule."""

    school, _branch, _lesson = school_with_one_lesson
    reader = _reader(school, SchoolStaffDataScope.OWN)

    url = reverse("school-availability", kwargs={"school_uuid": school.uuid})
    response = authenticated_client(reader.user).patch(
        url,
        {"weeklyAvailability": EMPTY_WEEK, "dateExceptions": []},
        format="json",
    )

    assert response.status_code == 400
    [message] = response.data["conflicts"]
    assert OUT_OF_REACH_STUDENT in message
    assert "Lena" not in message


def test_a_reader_who_manages_lessons_gets_each_lesson_with_its_actions(school_with_one_lesson):
    """The dialog offers moving and cancelling from this payload, not from a prefetched page."""
    school, _branch, lesson = school_with_one_lesson
    reader = _reader(school, SchoolStaffDataScope.SCHOOL)

    [conflict] = _preview(reader, school).data["conflictingLessons"]

    assert conflict["lesson"]["uuid"] == str(lesson.uuid)
    assert conflict["lesson"]["canReschedule"] is True
    assert conflict["lesson"]["canCancel"] is True


@pytest.mark.parametrize(
    "scope",
    [SchoolStaffDataScope.BRANCHES, SchoolStaffDataScope.OWN],
)
def test_a_narrower_reader_gets_no_lesson_payload(school_with_one_lesson, scope):
    school, _branch, _lesson = school_with_one_lesson
    reader = _reader(school, scope)

    [conflict] = _preview(reader, school).data["conflictingLessons"]

    assert conflict["lesson"] is None
