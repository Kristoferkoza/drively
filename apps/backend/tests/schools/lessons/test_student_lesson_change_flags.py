"""The learner's calendar says what may still change, and the backend decides it.

Three copies of the window rule disagreed exactly on the boundary; now one function answers and the event carries the answer.
"""

from datetime import UTC, datetime, time, timedelta
from types import SimpleNamespace

import pytest
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from apps.schools.models import DrivingLessonStatus
from apps.schools.services.student_lesson_changes import describe_student_lesson_changes
from tests.helpers.api import authenticated_client
from tests.schools.lessons.test_student_calendar import (
    _calendar_url,
    _create_student_calendar_fixture,
    _events_by_type,
    create_driving_lesson,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _lesson(*, now, starts_in_hours, policy_hours=24, status=DrivingLessonStatus.SCHEDULED):
    return SimpleNamespace(
        status=status,
        starts_at=now + timedelta(hours=starts_in_hours),
        school=SimpleNamespace(cancellation_policy_hours=policy_hours),
    )


def test_exactly_on_the_window_boundary_the_lesson_may_still_move():
    now = timezone.now()
    lesson = _lesson(now=now, starts_in_hours=24)

    assert describe_student_lesson_changes(lesson, now=now) == {
        "canReschedule": True,
        "canCancel": True,
        "cancellationCost": "free",
        "freeChangeDeadlineAt": now,
    }
    assert describe_student_lesson_changes(lesson, now=now + timedelta(seconds=1)) == {
        "canReschedule": False,
        "canCancel": True,
        "cancellationCost": "hours_forfeited",
        "freeChangeDeadlineAt": now,
    }


def test_a_started_or_unconfirmed_lesson_offers_nothing():
    now = timezone.now()

    started = describe_student_lesson_changes(_lesson(now=now, starts_in_hours=0), now=now)
    assert (started["canReschedule"], started["canCancel"]) == (False, False)

    proposed = describe_student_lesson_changes(
        _lesson(now=now, starts_in_hours=72, status=DrivingLessonStatus.PROPOSED), now=now
    )
    assert proposed == {
        "canReschedule": False,
        "canCancel": False,
        "cancellationCost": "free",
        "freeChangeDeadlineAt": now + timedelta(hours=48),
    }


def test_my_course_calendar_event_carries_the_change_flags():
    student, school, enrollment, instructor, vehicle, category, _slot = (
        _create_student_calendar_fixture()
    )
    slot_date = get_next_available_lesson_start(days_ahead=2).date()
    starts_at = timezone.make_aware(datetime.combine(slot_date, time(12, 0)))
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        ends_at=timezone.make_aware(datetime.combine(slot_date, time(13, 0))),
        practice_units=1,
    )
    client = authenticated_client(student)
    query = {"dateFrom": timezone.localdate().isoformat(), "dateTo": slot_date.isoformat()}

    [event] = _events_by_type(client.get(_calendar_url(enrollment), query), "lesson")
    assert (event["canReschedule"], event["canCancel"], event["cancellationCost"]) == (
        True,
        True,
        "free",
    )
    # Real hours, as the write checks them: across a clock change the wall time moves by one.
    assert parse_datetime(event["freeChangeDeadlineAt"]) == starts_at.astimezone(UTC) - timedelta(
        hours=24
    )

    # A week-long window certainly covers a lesson two to four days out.
    school.cancellation_policy_hours = 24 * 7
    school.save(update_fields=["cancellation_policy_hours"])

    [event] = _events_by_type(client.get(_calendar_url(enrollment), query), "lesson")
    assert (event["canReschedule"], event["canCancel"], event["cancellationCost"]) == (
        False,
        True,
        "hours_forfeited",
    )
    assert parse_datetime(event["freeChangeDeadlineAt"]) == starts_at.astimezone(UTC) - timedelta(
        hours=24 * 7
    )
