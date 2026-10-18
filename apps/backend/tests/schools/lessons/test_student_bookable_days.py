from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_weekly_availability,
    get_next_available_lesson_start,
)
from tests.schools.lessons.test_student_calendar import _create_student_calendar_fixture

pytestmark = pytest.mark.django_db


def _bookable_days(student, enrollment, *, days_after_slot=3):
    slot_date = get_next_available_lesson_start(days_ahead=2).date()
    response = authenticated_client(student).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/bookable-days/",
        {
            "dateFrom": timezone.localdate().isoformat(),
            "dateTo": (slot_date + timedelta(days=days_after_slot)).isoformat(),
        },
    )
    assert response.status_code == 200, response.content
    return response.data["bookableDays"]


def test_only_the_day_with_a_free_slot_is_marked():
    student, _school, enrollment, *_rest = _create_student_calendar_fixture()

    days = _bookable_days(student, enrollment)

    assert days == [get_next_available_lesson_start(days_ahead=2).date().isoformat()]


def test_a_day_whose_only_slot_another_learner_took_is_not_marked():
    student, school, enrollment, instructor, vehicle, category, _slot = (
        _create_student_calendar_fixture()
    )
    slot_date = get_next_available_lesson_start(days_ahead=2).date()
    other = create_enrollment(
        user=create_user("calendar-other-learner@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    create_driving_lesson(
        enrollment=other,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=timezone.make_aware(datetime.combine(slot_date, time(10, 0))),
        ends_at=timezone.make_aware(datetime.combine(slot_date, time(11, 30))),
        practice_units=1.5,
    )

    assert _bookable_days(student, enrollment) == []


def test_a_slot_longer_than_the_hours_left_does_not_mark_its_day():
    student, _school, enrollment, *_rest = _create_student_calendar_fixture(
        practice_done=29, practice_required=30
    )

    assert _bookable_days(student, enrollment) == []


def test_slots_of_another_instructor_or_another_school_mark_nothing():
    student, school, enrollment, instructor, _vehicle, _category, slot = (
        _create_student_calendar_fixture()
    )
    slot.is_active = False
    slot.save(update_fields=["is_active"])
    slot_date = slot.date
    colleague = create_membership(
        create_user("calendar-colleague@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    elsewhere = create_membership(
        instructor.user,
        create_school("OSK Kalendarz Obcy"),
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    for membership in (colleague, elsewhere):
        create_weekly_availability(membership.school, membership, start=time(9, 0), end=time(14, 0))
        create_bookable_lesson_slot(membership.school, membership, date_value=slot_date)

    assert _bookable_days(student, enrollment) == []


def test_a_course_without_an_assigned_instructor_marks_nothing():
    student, _school, enrollment, *_rest = _create_student_calendar_fixture(
        assigned_instructor=None, instructor_name=""
    )

    assert _bookable_days(student, enrollment) == []


def test_another_learners_course_is_not_found():
    _student, _school, enrollment, *_rest = _create_student_calendar_fixture()

    response = authenticated_client(create_user("calendar-intruder@example.com")).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/bookable-days/"
    )

    assert response.status_code == 404
