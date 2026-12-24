"""The office adds practice hours to a course once its own are used up, optionally sold
with an instalment; planning then goes past the old limit.
"""

from datetime import date
from decimal import Decimal

import pytest
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from apps.schools.models import CourseInstallment, CoursePracticeHoursAddition
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.course_settlement import get_course_settlement
from apps.schools.serializers.student_timeline import build_school_student_timeline
from apps.schools.services.lesson_practice_units import validate_course_practice_capacity
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    load_student_card,
)

pytestmark = pytest.mark.django_db


def _setup(permissions=OWNER_WORK_PERMISSIONS, **course):
    school = create_school()
    office = create_user("hours-office@example.com")
    learner = create_user("hours-learner@example.com")
    create_membership(office, school, permissions)
    enrollment = create_enrollment(
        user=learner,
        school=school,
        started_at=date(2026, 9, 1),
        practice_required=Decimal(30),
        practice_done=Decimal(30),
        **course,
    )
    return authenticated_client(office), school, enrollment, office


def _url(school, enrollment):
    return f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/practice-hours/"


def _payload(**overrides):
    return {"hours": "2", "reason": "Dodatkowe jazdy przed egzaminem", **overrides}


def test_the_office_raises_the_limit_and_planning_goes_past_the_old_one():
    client, school, enrollment, office = _setup()
    with pytest.raises(ValidationError):
        validate_course_practice_capacity(enrollment=enrollment, practice_units=Decimal(2))

    response = client.post(_url(school, enrollment), _payload(), format="json")

    assert response.status_code == 201
    assert response.json() == {"practiceRequired": 32.0, "totalPrice": 0}
    enrollment.refresh_from_db()
    assert enrollment.practice_required == Decimal(32)
    validate_course_practice_capacity(enrollment=enrollment, practice_units=Decimal(2))

    addition = CoursePracticeHoursAddition.objects.get(enrollment=enrollment)
    assert addition.hours == Decimal(2)
    assert addition.created_by == office
    assert addition.installment is None


def test_the_course_history_says_who_added_how_many_and_why():
    client, school, enrollment, _office = _setup()
    client.post(_url(school, enrollment), _payload(hours="1.5"), format="json")

    events = build_school_student_timeline(load_student_card(enrollment), show_amounts=True)

    added = [event for event in events if event["type"] == "PRACTICE_HOURS_ADDED"]
    assert len(added) == 1
    assert added[0]["category"] == "COURSE"
    assert added[0]["description"] == "+1,5 godz. · Dodatkowe jazdy przed egzaminem"


def test_sold_hours_raise_the_price_and_add_an_instalment():
    client, school, enrollment, _office = _setup(total_price=3000)
    CourseInstallment.objects.create(enrollment=enrollment, amount=3000, due_on=date(2026, 9, 1))

    response = client.post(
        _url(school, enrollment),
        _payload(amount=400, dueOn="2026-11-15"),
        format="json",
    )

    assert response.status_code == 201
    assert response.json()["totalPrice"] == 3400
    added = CourseInstallment.objects.get(enrollment=enrollment, amount=400)
    assert added.due_on == date(2026, 11, 15)
    assert added.note == "Dodatkowe jazdy przed egzaminem"
    assert CoursePracticeHoursAddition.objects.get(enrollment=enrollment).installment == added
    enrollment.refresh_from_db()
    assert get_course_settlement(enrollment)["agreed"] == 3400


def test_the_history_keeps_the_amount_out_of_a_view_without_money():
    client, school, enrollment, _office = _setup(total_price=3000)
    client.post(_url(school, enrollment), _payload(amount=400, dueOn="2026-11-15"), format="json")

    events = build_school_student_timeline(load_student_card(enrollment), show_amounts=True)

    added = next(event for event in events if event["type"] == "PRACTICE_HOURS_ADDED")
    assert "zł" not in added["description"]


def test_an_amount_past_the_price_column_is_refused():
    client, school, enrollment, _office = _setup(total_price=2_147_483_000)

    response = client.post(
        _url(school, enrollment), _payload(amount=1000, dueOn="2026-11-15"), format="json"
    )

    assert response.status_code == 400
    enrollment.refresh_from_db()
    assert enrollment.total_price == 2_147_483_000
    assert not CoursePracticeHoursAddition.objects.exists()


def test_a_price_not_agreed_yet_stays_zero_and_the_instalment_is_still_added():
    client, school, enrollment, _office = _setup(total_price=0)

    response = client.post(
        _url(school, enrollment), _payload(amount=400, dueOn="2026-11-15"), format="json"
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.total_price == 0
    assert CourseInstallment.objects.filter(enrollment=enrollment, amount=400).exists()


@pytest.mark.parametrize(
    "payload",
    [
        _payload(hours="0"),
        _payload(hours="0.3"),
        _payload(hours="21"),
        _payload(reason=""),
        _payload(amount=400),
    ],
    ids=["zero", "not-half-hours", "over-twenty", "no-reason", "amount-without-due-date"],
)
def test_an_invalid_addition_changes_nothing(payload):
    client, school, enrollment, _office = _setup()

    response = client.post(_url(school, enrollment), payload, format="json")

    assert response.status_code == 400
    enrollment.refresh_from_db()
    assert enrollment.practice_required == Decimal(30)
    assert not CoursePracticeHoursAddition.objects.exists()


def test_the_limit_never_passes_its_ceiling():
    client, school, enrollment, _office = _setup()
    enrollment.practice_required = Decimal(99)
    enrollment.save(update_fields=["practice_required"])

    response = client.post(_url(school, enrollment), _payload(hours="2"), format="json")

    assert response.status_code == 400
    enrollment.refresh_from_db()
    assert enrollment.practice_required == Decimal(99)


def test_a_closed_course_takes_no_hours():
    client, school, enrollment, _office = _setup()
    enrollment.closed_at = enrollment.created_at
    enrollment.save(update_fields=["closed_at"])

    response = client.post(_url(school, enrollment), _payload(), format="json")

    assert response.status_code == 400
    assert not CoursePracticeHoursAddition.objects.exists()


def test_reading_the_roster_is_not_enough():
    viewer = {**EMPTY_WORK_PERMISSIONS, "canViewStudents": True}
    client, school, enrollment, _office = _setup(permissions=viewer)

    response = client.post(_url(school, enrollment), _payload(), format="json")

    assert response.status_code == 403
    assert not CoursePracticeHoursAddition.objects.exists()


def test_an_unauthenticated_request_is_refused():
    _client, school, enrollment, _office = _setup()

    response = APIClient().post(_url(school, enrollment), _payload(), format="json")

    assert response.status_code == 401


def test_another_schools_course_is_not_found():
    client, school, _enrollment, _office = _setup()
    other_school = create_school("OSK Obca Godziny")
    stranger = create_enrollment(
        user=create_user("hours-stranger@example.com"),
        school=other_school,
        started_at=date(2026, 9, 1),
    )

    via_own_school = client.post(_url(school, stranger), _payload(), format="json")
    in_other_school = client.post(_url(other_school, stranger), _payload(), format="json")

    assert via_own_school.status_code == 404
    assert in_other_school.status_code == 404
    stranger.refresh_from_db()
    assert stranger.practice_required == Decimal(30)
