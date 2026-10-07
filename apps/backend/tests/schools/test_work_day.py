from datetime import date, timedelta
from unittest import mock

import pytest
from django.utils import timezone

from apps.schools.models import DrivingLessonStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.dashboard.lessons import get_instructor_today_lessons
from apps.schools.selectors.work_day import documentation_backlog, work_day_for
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _lesson(membership, *, starts_at, status=DrivingLessonStatus.SCHEDULED):
    # A lesson needs exactly one source (`driving_lesson_single_source`), so it
    # hangs off an enrolment rather than a standalone hour balance.
    student = create_user(email=f"work-day-student-{starts_at.timestamp()}@example.com")
    enrollment = create_enrollment(
        user=student,
        school=membership.school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    return create_driving_lesson(
        enrollment=enrollment,
        school=membership.school,
        instructor=membership,
        category=get_category(),
        status=status,
        starts_at=starts_at,
    )


def _instructor_at(school, email):
    user = create_user(email=email)
    return create_membership(user, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])


def _at(hour):
    """A local time today, so the day boundary is the school's, not UTC's."""
    return timezone.localtime().replace(hour=hour, minute=0, second=0, microsecond=0)


def test_work_day_counts_todays_lessons_and_names_the_next_one():
    school = create_school()
    membership = _instructor_at(school, "work-day-mine@example.com")
    _lesson(membership, starts_at=_at(14))
    _lesson(membership, starts_at=_at(9))

    [entry] = work_day_for(membership.user, now=_at(7))

    assert entry["lessons_today"] == 2
    assert timezone.localtime(entry["next_lesson_at"]).hour == 9
    assert entry["school_name"] == school.name


def test_today_leaves_out_an_ended_lesson_and_keeps_one_under_way():
    school = create_school()
    membership = _instructor_at(school, "work-day-midday@example.com")
    _lesson(membership, starts_at=_at(8))
    _lesson(membership, starts_at=_at(11))
    _lesson(membership, starts_at=_at(15))

    [entry] = work_day_for(membership.user, now=_at(12))

    # 08:00-09:30 is over; 11:00-12:30 is still under way, so it is the next one.
    assert entry["lessons_today"] == 2
    assert timezone.localtime(entry["next_lesson_at"]).hour == 11


def test_start_the_dashboard_tile_and_the_lesson_list_count_the_same_day():
    school = create_school()
    membership = _instructor_at(school, "work-day-same-count@example.com")
    _lesson(membership, starts_at=_at(8))
    _lesson(membership, starts_at=_at(11))
    _lesson(membership, starts_at=_at(15))
    noon = _at(12)
    client = authenticated_client(membership.user)

    with mock.patch("django.utils.timezone.now", return_value=noon):
        listed = client.get(
            f"/api/v1/schools/memberships/{school.uuid}/lessons/",
            {"status": "SCHEDULED", "term": "today"},
        )
    [entry] = work_day_for(membership.user, now=noon)

    assert listed.status_code == 200
    assert listed.data["totalCount"] == 2
    assert entry["lessons_today"] == 2
    assert get_instructor_today_lessons(membership, now=noon).count() == 2


def test_work_day_ignores_another_instructors_lessons():
    school = create_school()
    mine = _instructor_at(school, "work-day-a@example.com")
    theirs = _instructor_at(school, "work-day-b@example.com")
    _lesson(theirs, starts_at=_at(10))

    [entry] = work_day_for(mine.user, now=_at(7))

    assert entry["lessons_today"] == 0
    assert entry["next_lesson_at"] is None


def test_work_day_ignores_tomorrow():
    school = create_school()
    membership = _instructor_at(school, "work-day-tomorrow@example.com")
    _lesson(membership, starts_at=_at(10) + timedelta(days=1))

    [entry] = work_day_for(membership.user, now=_at(7))

    assert entry["lessons_today"] == 0


def test_work_day_ignores_a_cancelled_lesson():
    school = create_school()
    membership = _instructor_at(school, "work-day-cancelled@example.com")
    _lesson(membership, starts_at=_at(11), status=DrivingLessonStatus.CANCELLED)

    [entry] = work_day_for(membership.user, now=_at(7))

    assert entry["lessons_today"] == 0


def test_work_day_is_empty_for_somebody_who_works_nowhere():
    # A learner asking this question is not an error, it is the common case:
    # the home screen only calls it when the nav state says there is a school.
    user = create_user(email="work-day-learner@example.com")

    assert work_day_for(user, now=_at(7)) == []


def test_work_day_reports_each_school_separately():
    first = create_school(name="OSK Pierwsza")
    second = create_school(name="OSK Druga")
    user = create_user(email="work-day-two-schools@example.com")
    membership_one = create_membership(user, first, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])
    create_membership(user, second, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])
    _lesson(membership_one, starts_at=_at(8))

    entries = work_day_for(user, now=_at(7))

    assert len(entries) == 2
    by_name = {entry["school_name"]: entry for entry in entries}
    assert by_name["OSK Pierwsza"]["lessons_today"] == 1
    assert by_name["OSK Druga"]["lessons_today"] == 0


def test_work_day_endpoint_reports_the_day_under_row_level_security():
    # Through the API on purpose: the RLS floor is put on per request, so a
    # selector called directly in a test never sits under it and a missing
    # school scope would stay invisible.
    school = create_school()
    membership = _instructor_at(school, "work-day-api@example.com")
    _lesson(membership, starts_at=_at(9))
    client = authenticated_client(membership.user)
    morning = _at(7)

    with mock.patch("django.utils.timezone.now", return_value=morning):
        response = client.get("/api/v1/dashboard/praca/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["schoolName"] == school.name
    assert response.data[0]["lessonsToday"] == 1
    assert response.data[0]["nextLessonAt"] is not None


def test_work_day_endpoint_is_empty_for_somebody_who_works_nowhere():
    user = create_user(email="work-day-api-learner@example.com")
    client = authenticated_client(user)

    response = client.get("/api/v1/dashboard/praca/")

    assert response.status_code == 200
    assert response.data == []


def _documented_lesson(membership, *, ended_hours_ago):
    # A completed lesson gets its official entry from the same service the
    # completion runs, so the entry is outstanding exactly as in production.
    ends_at = timezone.now() - timedelta(hours=ended_hours_ago)
    lesson = _lesson(membership, starts_at=ends_at - timedelta(minutes=90))
    lesson.status = DrivingLessonStatus.COMPLETED
    lesson.completed_by = membership.user
    lesson.completed_at = lesson.ends_at
    lesson.save(update_fields=["status", "completed_by", "completed_at", "updated_at"])
    entry, _ = ensure_lesson_completion_documentation(lesson=lesson, created_by=membership.user)
    return entry


def test_documentation_backlog_counts_outstanding_and_late_entries_in_the_members_scope():
    school = create_school("OSK Dokumentacja")
    mine = _instructor_at(school, "work-day-docs-mine@example.com")
    theirs = _instructor_at(school, "work-day-docs-theirs@example.com")
    manager = create_membership(
        create_user("work-day-docs-manager@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    # Past the school's 72-hour reminder threshold, and one well inside it.
    _documented_lesson(mine, ended_hours_ago=200)
    _documented_lesson(theirs, ended_hours_ago=2)
    now = timezone.now()

    assert documentation_backlog(manager, now=now) == {"outstanding": 2, "overdue": 1}
    assert documentation_backlog(mine, now=now) == {"outstanding": 1, "overdue": 1}
    assert documentation_backlog(theirs, now=now) == {"outstanding": 1, "overdue": 0}

    response = authenticated_client(manager.user).get("/api/v1/dashboard/praca/")
    assert response.status_code == 200
    [entry] = response.data
    assert entry["outstandingDocumentation"] == 2
    assert entry["overdueDocumentation"] == 1


def test_a_card_waiting_for_the_learner_is_not_the_instructors_late_entry():
    school = create_school("OSK Dokumentacja Kursant")
    mine = _instructor_at(school, "work-day-docs-waiting@example.com")
    entry = _documented_lesson(mine, ended_hours_ago=100)
    now = timezone.now()

    assert documentation_backlog(mine, now=now) == {"outstanding": 1, "overdue": 1}

    entry.instructor_signed_at = now - timedelta(hours=99)
    entry.save(update_fields=["instructor_signed_at", "updated_at"])

    assert documentation_backlog(mine, now=now) == {"outstanding": 1, "overdue": 0}
