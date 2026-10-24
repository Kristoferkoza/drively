"""A date far in the future is a 400 with a Polish reason or an ignored filter, not a 500 from the arithmetic after it."""

import uuid

import pytest
from django.utils import timezone
from rest_framework import serializers
from rest_framework.test import APIClient

from apps.common.date_fields import (
    NONEXISTENT_DATE_MESSAGE,
    OUT_OF_RANGE_MESSAGE,
    BoundedDateField,
    BoundedDateTimeField,
)
from apps.common.day_bounds import week_start_for
from apps.schools.models import SchoolStaffDataScope
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user as create_staff_user
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

COURSE = uuid.uuid4()


@pytest.mark.parametrize(
    ("field", "value"),
    [
        (BoundedDateField(), "2027-02-29"),
        (BoundedDateField(), "2026-04-31"),
        (BoundedDateTimeField(), "2027-02-29T10:00:00+01:00"),
    ],
    ids=["leap-day", "april-31", "date-time"],
)
def test_a_well_formed_day_that_does_not_exist_is_named_as_such(field, value):
    with pytest.raises(serializers.ValidationError) as refusal:
        field.run_validation(value)

    assert refusal.value.detail == [NONEXISTENT_DATE_MESSAGE]


def test_a_date_in_another_shape_keeps_the_format_message():
    with pytest.raises(serializers.ValidationError) as refusal:
        BoundedDateField().run_validation("29.02.2027")

    assert refusal.value.detail[0].code == "invalid"


@pytest.mark.parametrize(
    ("url", "field"),
    [
        ("/api/v1/licensing/categories/?birthDate=9990-01-01", "birthDate"),
        (
            "/api/v1/licensing/categories/?existingCategory=A2&existingIssuedAt=9990-01-01",
            "existingIssuedAt",
        ),
    ],
    ids=["birth-date", "existing-issued-at"],
)
def test_the_anonymous_eligibility_preview_refuses_a_far_future_date(url, field):
    response = APIClient().get(url)

    assert response.status_code == 400
    assert response.data[field] == [OUT_OF_RANGE_MESSAGE]


@pytest.mark.parametrize(
    "url",
    [
        "/api/v1/schools/calendar/range/?dateFrom=9999-12-25",
        f"/api/v1/schools/my-courses/{COURSE}/calendar/range/?dateFrom=9999-12-25",
        f"/api/v1/schools/my-courses/{COURSE}/lessons/available-slots/?dateFrom=9999-12-25",
        f"/api/v1/schools/my-courses/{COURSE}/calendar/bookable-days/?dateFrom=9999-12-25",
    ],
    ids=["user-calendar", "course-calendar", "available-slots", "bookable-days"],
)
def test_a_date_range_starting_near_the_end_of_time_is_refused(url):
    client = authenticated_client(create_user(email="kalendarz@example.com"))

    response = client.get(url)

    assert response.status_code == 400
    assert response.data["dateFrom"] == [OUT_OF_RANGE_MESSAGE]


def test_a_reminder_due_in_the_far_future_is_refused():
    client = authenticated_client(create_user(email="przypomnienie@example.com"))

    response = client.post(
        "/api/v1/driver-zone/reminders/",
        {"title": "Badanie techniczne", "dueDate": "9990-01-01", "repeatIntervalMonths": 12},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["dueDate"] == [OUT_OF_RANGE_MESSAGE]


def test_the_school_calendar_refuses_a_range_ending_at_the_end_of_time():
    manager = create_staff_user("kalendarz-szkoly@example.com")
    school = create_school("OSK Koniec Czasu")
    create_membership(
        manager, school, OWNER_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.SCHOOL
    )

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/?dateFrom=9999-12-25&dateTo=9999-12-31"
    )

    assert response.status_code == 400
    assert response.data["dateTo"] == [OUT_OF_RANGE_MESSAGE]


def test_the_staff_workload_shows_this_week_for_a_week_at_the_end_of_time():
    manager = create_staff_user("obciazenie-kadry@example.com")
    school = create_school("OSK Ostatni Tydzień")
    create_membership(
        manager, school, OWNER_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.SCHOOL
    )

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/workload/?weekStart=9999-12-31"
    )

    assert response.status_code == 200
    assert response.data["weekStart"] == week_start_for(timezone.localdate()).isoformat()
