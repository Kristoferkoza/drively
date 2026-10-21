"""Sentences that carry a count read right for 1, 2 and 5, where Polish nouns change form."""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import DrivingLessonStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.serializers.student_risks import build_school_student_risks
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    get_category,
    load_student_card,
)

pytestmark = pytest.mark.django_db


def _course_with_lessons(status, count):
    school = create_school("OSK Liczebniki")
    instructor = create_membership(
        create_user("instruktor-liczebniki@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    course = create_enrollment(
        user=create_user("kursant-liczebniki@example.com"),
        school=school,
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    for days_ago in range(1, count + 1):
        create_driving_lesson(
            enrollment=course,
            school=school,
            category=get_category("B"),
            instructor=instructor,
            status=status,
            starts_at=timezone.now() - timedelta(days=days_ago),
        )
    return course


def _risk_descriptions(course, code):
    return [
        risk["description"]
        for risk in build_school_student_risks(load_student_card(course))
        if risk["code"] == code
    ]


@pytest.mark.parametrize("count", [1, 2, 5])
def test_the_no_show_risk_states_the_count(count):
    course = _course_with_lessons(DrivingLessonStatus.NO_SHOW, count)

    assert _risk_descriptions(course, "LESSON_NO_SHOW") == [
        f"Oznaczone nieobecności w tym kursie: {count}. "
        "Ustal z kursantem kolejny termin i zasady odrabiania."
    ]


@pytest.mark.parametrize("count", [2, 5])
def test_the_cancelled_lessons_risk_states_the_count(count):
    course = _course_with_lessons(DrivingLessonStatus.CANCELLED, count)

    assert _risk_descriptions(course, "MANY_CANCELLED_LESSONS") == [
        f"Odwołane jazdy w tym kursie: {count}. Sprawdź przyczynę."
    ]


def test_a_single_cancelled_lesson_is_not_a_risk():
    course = _course_with_lessons(DrivingLessonStatus.CANCELLED, 1)

    assert _risk_descriptions(course, "MANY_CANCELLED_LESSONS") == []


@pytest.mark.parametrize("extra", [1, 2, 5])
def test_an_availability_conflict_counts_the_lessons_it_does_not_name(extra):
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    # Three lessons are named in the message; the rest are only counted. Short
    # lessons keep all of them inside the 8:00-18:00 hours the fixture opens.
    for index in range(3 + extra - 1):
        starts_at = lesson.ends_at + timedelta(minutes=50 * index)
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            category=lesson.category,
            instructor=instructor,
            vehicle=lesson.vehicle,
            starts_at=starts_at,
            ends_at=starts_at + timedelta(minutes=50),
        )

    response = authenticated_client(instructor_user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "dateExceptions": [
                {
                    "date": lesson.starts_at.date().isoformat(),
                    "from": "06:00",
                    "to": "23:30",
                    "isAvailable": False,
                    "note": "Urlop instruktora",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert f" i jeszcze {extra}. Najpierw przełóż" in response.data["conflicts"][0]
