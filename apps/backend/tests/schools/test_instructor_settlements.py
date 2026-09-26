"""L26-FIN-03, what the school owes its instructors for a period.

Hours come from lessons that actually happened. Money is gated: whoever runs
lessons sees the hours, only finance roles see what a colleague earns.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    DrivingLessonStatus,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

SETTLEMENTS_URL = "/api/v1/schools/memberships/{uuid}/instructor-settlements/"


def _staff(school, slug, permissions, **extra):
    return create_membership(
        create_user(f"settle-{slug}-{school.pk}@example.com", **extra),
        school,
        permissions,
        categories=["B"],
    )


def _client(membership):
    return authenticated_client(membership.user)


def _completed_lesson(school, instructor, *, hours=2, slug="a", days_ago=1):
    student = create_user(f"settle-student-{slug}-{school.pk}@example.com")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )
    vehicle = create_vehicle(school, get_category("B"))
    starts_at = timezone.now() - timedelta(days=days_ago)
    return create_driving_lesson(
        school=school,
        category=get_category("B"),
        enrollment=enrollment,
        instructor=instructor,
        vehicle=vehicle,
        status=DrivingLessonStatus.COMPLETED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=hours),
    )


def _period():
    today = timezone.localdate()
    return {
        "dateFrom": (today - timedelta(days=7)).isoformat(),
        "dateTo": today.isoformat(),
    }


def test_the_requested_period_is_read_and_not_silently_replaced_by_the_default():
    """A query param nobody reads fails silently: the filter is skipped and the
    caller gets the default period back, which looks like an answer.

    So the period asked for here is deliberately wider than the default (which
    starts on the first of the current month) and holds a lesson the default
    would drop. If the param name on either side ever stops matching, this row
    disappears and the test says so.
    """
    school = create_school("OSK Rozliczenia Okres")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(
        school, "instructor", INSTRUCTOR_WORK_PERMISSIONS, first_name="Ewa", last_name="Stara"
    )
    _completed_lesson(school, instructor, hours=2, days_ago=60)

    today = timezone.localdate()
    response = _client(manager).get(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"dateFrom": (today - timedelta(days=90)).isoformat(), "dateTo": today.isoformat()},
    )

    assert response.status_code == 200
    assert len(response.data["rows"]) == 1
    assert Decimal(response.data["rows"][0]["hours"]) == Decimal("2.00")


def test_hours_and_amount_are_reported_for_a_finance_role():
    school = create_school("OSK Rozliczenia")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(
        school, "instructor", INSTRUCTOR_WORK_PERMISSIONS, first_name="Jan", last_name="Nowak"
    )
    instructor.hourly_rate = 60
    instructor.save(update_fields=["hourly_rate"])
    _completed_lesson(school, instructor, hours=2)

    response = _client(manager).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    row = response.data["rows"][0]
    assert row["instructorName"] == "Jan Nowak"
    assert Decimal(row["hours"]) == Decimal("2.00")
    assert row["hourlyRate"] == 60
    assert row["amount"] == 120
    assert response.data["showAmounts"] is True


def test_a_missing_rate_reports_hours_and_says_the_rate_is_missing():
    """A zero would read like 'we owe nothing', which is a different claim."""
    school = create_school("OSK Rozliczenia Bez Stawki")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    _completed_lesson(school, instructor, hours=3, slug="b")

    response = _client(manager).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    row = response.data["rows"][0]
    assert Decimal(row["hours"]) == Decimal("3.00")
    assert row["amount"] is None
    assert row["rateMissing"] is True


def _rated_instructor(school, slug, rate):
    instructor = _staff(school, slug, INSTRUCTOR_WORK_PERMISSIONS)
    instructor.hourly_rate = rate
    instructor.save(update_fields=["hourly_rate"])
    _completed_lesson(school, instructor, hours=2, slug=slug)
    return instructor


@pytest.mark.parametrize(
    ("rates", "total", "missing"),
    [
        pytest.param((60, 50), 220, 0, id="every-rate"),
        pytest.param((60, None), 120, 1, id="some-rates"),
        pytest.param((None, None), None, 2, id="no-rate"),
    ],
)
def test_the_total_adds_only_priced_rows_and_says_how_many_it_left_out(rates, total, missing):
    """Without any rate the total is unknown, not zero, and a partial one says so."""
    school = create_school("OSK Rozliczenia Suma")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    for index, rate in enumerate(rates):
        _rated_instructor(school, f"sum-{index}", rate)

    response = _client(manager).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.data["totalAmount"] == total
    assert response.data["missingRateCount"] == missing


def test_an_instructor_sees_hours_but_never_the_money():
    school = create_school("OSK Rozliczenia Zakres")
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    instructor.hourly_rate = 70
    instructor.save(update_fields=["hourly_rate"])
    _completed_lesson(school, instructor, hours=2, slug="c")

    response = _client(instructor).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    assert response.data["showAmounts"] is False
    row = response.data["rows"][0]
    assert row["hourlyRate"] is None
    assert row["amount"] is None
    assert Decimal(row["hours"]) == Decimal("2.00")


def test_an_instructor_sees_only_their_own_row_not_the_whole_roster():
    """QA-DESIGN-029: the panel denies an instructor the staff roster; the
    API behind it must not hand over the whole team's hours instead."""
    school = create_school("OSK Rozliczenia Sklad")
    requesting = _staff(
        school, "requesting", INSTRUCTOR_WORK_PERMISSIONS, first_name="Ja", last_name="Sam"
    )
    colleague = _staff(
        school, "colleague", INSTRUCTOR_WORK_PERMISSIONS, first_name="Kolega", last_name="Inny"
    )
    _completed_lesson(school, requesting, hours=2, slug="own")
    _completed_lesson(school, colleague, hours=5, slug="colleague")

    response = _client(requesting).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    assert [row["instructorName"] for row in response.data["rows"]] == ["Ja Sam"]


def test_the_settlement_roster_follows_the_stored_scope():
    """QA-DESIGN-029 worried that emptying this roster would read as "the school
    owes nobody anything", and answered it by letting an unclassified permission
    map see everyone. That answer does not survive the removal of roles, because
    then every map is unclassified. The scope answers it instead, and it answers
    it out loud: a finance viewer scoped to the school sees the whole roster, the
    same person scoped to their own rows sees their own."""
    school = create_school("OSK Rozliczenia Widok Finansow")
    viewer = create_membership(
        create_user("settle-finance-viewer@example.com"),
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewLessons": True, "canViewFinances": True},
    )
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    instructor.hourly_rate = 60
    instructor.save(update_fields=["hourly_rate"])
    _completed_lesson(school, instructor, hours=2, slug="viewer")

    viewer.data_scope = SchoolStaffDataScope.SCHOOL
    viewer.save(update_fields=["data_scope"])

    response = _client(viewer).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    assert response.data["showAmounts"] is True
    assert len(response.data["rows"]) == 1

    viewer.data_scope = SchoolStaffDataScope.OWN
    viewer.save(update_fields=["data_scope"])

    response = _client(viewer).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    assert response.data["rows"] == []


def test_an_instructor_cannot_set_a_rate():
    school = create_school("OSK Rozliczenia Stawka")
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(instructor).post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(instructor.user.uuid), "hourlyRate": 999},
        format="json",
    )

    assert response.status_code == 403
    instructor.refresh_from_db()
    assert instructor.hourly_rate is None


def test_only_lessons_that_happened_are_counted():
    school = create_school("OSK Rozliczenia Odwolane")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    cancelled = _completed_lesson(school, instructor, hours=2, slug="d")
    cancelled.status = DrivingLessonStatus.CANCELLED
    cancelled.save(update_fields=["status"])

    response = _client(manager).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.data["rows"] == []


def test_the_manager_agrees_a_rate():
    school = create_school("OSK Rozliczenia Zapis")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(manager).post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(instructor.user.uuid), "hourlyRate": 55},
        format="json",
    )

    assert response.status_code == 200
    instructor.refresh_from_db()
    assert instructor.hourly_rate == 55
