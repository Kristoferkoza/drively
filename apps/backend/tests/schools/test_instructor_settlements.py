"""What the school owes its instructors for a period.

Hours come from lessons that actually happened. Money is gated: whoever runs
lessons sees the hours, only finance roles see what a colleague earns.
"""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffDataScope,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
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
    """An unread query param silently returns the default period, so the period here is wider
    than the default and holds a lesson it would drop.
    """
    school = create_school("OSK Rozliczenia Okres")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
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
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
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
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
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
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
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
    """The panel denies an instructor the staff roster; the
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
    """The scope decides the roster, out loud: a finance viewer scoped to the school sees
    everyone, the same person scoped to their own rows sees their own.
    """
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


def test_a_finance_reader_without_manage_cannot_set_a_rate():
    """Reading money opens the page and its amounts; agreeing a rate takes managing finances."""
    school = create_school("OSK Rozliczenia Podglad")
    reader = _staff(
        school,
        "reader",
        {**EMPTY_WORK_PERMISSIONS, "canViewLessons": True, "canViewFinances": True},
    )
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(reader).post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(instructor.user.uuid), "hourlyRate": 70},
        format="json",
    )

    assert response.status_code == 403
    instructor.refresh_from_db()
    assert instructor.hourly_rate is None


def test_only_lessons_that_happened_are_counted():
    school = create_school("OSK Rozliczenia Odwolane")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    cancelled = _completed_lesson(school, instructor, hours=2, slug="d")
    cancelled.status = DrivingLessonStatus.CANCELLED
    cancelled.save(update_fields=["status"])

    response = _client(manager).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.data["rows"] == []


def test_the_manager_agrees_a_rate():
    school = create_school("OSK Rozliczenia Zapis")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(manager).post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(instructor.user.uuid), "hourlyRate": 55},
        format="json",
    )

    assert response.status_code == 200
    instructor.refresh_from_db()
    assert instructor.hourly_rate == 55


@pytest.mark.parametrize("instructor_branch", ["there", None])
def test_a_branch_bookkeeper_sees_hours_but_not_the_rate_of_another_branch(instructor_branch):
    """The lesson took place here, so its hours count; the pay is agreed where the person works."""
    school = create_school("OSK Rozliczenia Oddzialy")
    here = Branch.objects.create(school=school, name="Tu")
    there = Branch.objects.create(school=school, name="Tam")
    bookkeeper = _staff(school, "branch-books", OWNER_WORK_PERMISSIONS)
    bookkeeper.data_scope = SchoolStaffDataScope.BRANCHES
    bookkeeper.save(update_fields=["data_scope"])
    bookkeeper.branches.set([here])
    colleague = _rated_instructor(school, "colleague", 50)
    colleague.branches.set([here])
    visitor = _rated_instructor(school, "visitor", 90)
    visitor.branches.set([there] if instructor_branch else [])
    _completed_lesson(school, visitor, hours=2, slug="visiting")
    DrivingLesson.objects.filter(school=school).update(branch=here)

    response = _client(bookkeeper).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 200
    rows = {str(row["instructorUuid"]): row for row in response.data["rows"]}
    visiting = rows[str(visitor.user.uuid)]
    assert Decimal(visiting["hours"]) > 0
    assert visiting["hourlyRate"] is None
    assert visiting["amount"] is None
    assert visiting["rateMissing"] is False
    assert rows[str(colleague.user.uuid)]["hourlyRate"] == 50
    assert response.data["missingRateCount"] == 0
    assert response.data["totalAmount"] == sum(
        row["amount"] for row in rows.values() if row["amount"] is not None
    )


@pytest.mark.parametrize(
    "who",
    ["stranger", SchoolStaffMembershipStatus.SUSPENDED, SchoolStaffMembershipStatus.REVOKED],
)
def test_settlements_do_not_exist_for_whoever_is_not_on_this_staff(who):
    school = create_school("OSK Rozliczenia Odmowa")
    instructor = _rated_instructor(school, "refused", 50)
    if who == "stranger":
        caller = _staff(create_school("OSK Rozliczenia Obok"), "outsider", OWNER_WORK_PERMISSIONS)
    else:
        caller = _staff(school, "former", OWNER_WORK_PERMISSIONS)
        caller.status = who
        caller.save(update_fields=["status"])
    client = _client(caller)

    read = client.get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())
    write = client.post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(instructor.user.uuid), "hourlyRate": 99},
        format="json",
    )

    assert (read.status_code, write.status_code) == (404, 404)
    instructor.refresh_from_db()
    assert instructor.hourly_rate == 50


def test_a_rate_cannot_be_agreed_for_an_instructor_of_another_school():
    school = create_school("OSK Rozliczenia Nasza")
    manager = _staff(school, "own-manager", OWNER_WORK_PERMISSIONS)
    foreign = _rated_instructor(create_school("OSK Rozliczenia Cudza"), "foreign", 50)

    response = _client(manager).post(
        SETTLEMENTS_URL.format(uuid=school.uuid),
        {"instructorUuid": str(foreign.user.uuid), "hourlyRate": 99},
        format="json",
    )

    assert response.status_code == 400
    foreign.refresh_from_db()
    assert foreign.hourly_rate == 50


def test_the_books_alone_do_not_open_the_lesson_hours():
    school = create_school("OSK Rozliczenia Bez Lekcji")
    bookkeeper = _staff(school, "books-only", {"canViewFinances": True})

    response = _client(bookkeeper).get(SETTLEMENTS_URL.format(uuid=school.uuid), _period())

    assert response.status_code == 403
