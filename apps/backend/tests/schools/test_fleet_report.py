"""What the cars did and which papers expire: hours a car did not drive, a lapsed document
still listed, and the questions the data cannot answer named rather than omitted.
"""

from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffDataScope,
    SchoolVehicleStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.dashboard import get_school_dashboard_vehicles
from apps.schools.selectors.fleet_report import DEFAULT_WINDOW_DAYS, build_fleet_report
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

# The wall clock, since the endpoint counts its window back from today;
# every fixture is relative to TODAY.
TODAY = timezone.localdate()
_counter = {"n": 0}


def _car(school, *, category="B", status=SchoolVehicleStatus.ACTIVE, **dates):
    _counter["n"] += 1
    return create_vehicle(
        school,
        get_category(category),
        model=f"Yaris {_counter['n']}",
        year=2024,
        registration_number=f"KR{_counter['n']:05d}",
        status=status,
        **dates,
    )


def _enroll(school):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"fleet-{_counter['n']}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def _lesson(school, vehicle, *, days_ago=5, hours=2, status=DrivingLessonStatus.COMPLETED):
    starts = timezone.make_aware(datetime.combine(TODAY - timedelta(days=days_ago), time(9, 0)))
    return create_driving_lesson(
        enrollment=_enroll(school),
        school=school,
        vehicle=vehicle,
        category=get_category("B"),
        status=status,
        starts_at=starts,
        ends_at=starts + timedelta(hours=hours),
    )


@pytest.fixture
def school():
    return create_school("OSK Flota")


@pytest.fixture
def reader(school):
    """An owner reading the whole school, the reach every count below assumes."""

    return create_membership(
        create_user("fleet-reader@example.com"), school, OWNER_WORK_PERMISSIONS
    )


def test_hours_come_from_the_lesson_length_not_from_a_lesson_count(school, reader):
    car = _car(school)
    _lesson(school, car, hours=2)
    _lesson(school, car, hours=1)

    report = build_fleet_report(reader, today=TODAY)

    assert report["vehicles"][0]["hours"] == 3.0
    assert report["vehicles"][0]["lessonCount"] == 2
    assert report["totalHours"] == 3.0


def test_only_completed_lessons_count_as_use(school, reader):
    """A scheduled lesson is an intention and a cancelled one is an hour lost."""
    car = _car(school)
    _lesson(school, car, hours=2)
    _lesson(school, car, hours=5, status=DrivingLessonStatus.SCHEDULED)
    _lesson(school, car, hours=5, status=DrivingLessonStatus.CANCELLED)

    assert build_fleet_report(reader, today=TODAY)["totalHours"] == 2.0


def test_lessons_older_than_the_window_are_left_out(school, reader):
    car = _car(school)
    _lesson(school, car, hours=2, days_ago=200)
    _lesson(school, car, hours=1, days_ago=10)

    assert build_fleet_report(reader, today=TODAY)["totalHours"] == 1.0
    assert build_fleet_report(reader, window_days=365, today=TODAY)["totalHours"] == 3.0


def test_a_lesson_with_no_car_recorded_belongs_to_no_car(school, reader):
    car = _car(school)
    _lesson(school, car, hours=2)
    lesson = _lesson(school, car, hours=4)
    DrivingLesson.objects.filter(pk=lesson.pk).update(vehicle=None)

    report = build_fleet_report(reader, today=TODAY)

    assert report["totalHours"] == 2.0
    assert len(report["vehicles"]) == 1


def test_the_busiest_car_comes_first(school, reader):
    quiet = _car(school)
    busy = _car(school)
    _lesson(school, quiet, hours=1)
    _lesson(school, busy, hours=6)

    vehicles = build_fleet_report(reader, today=TODAY)["vehicles"]

    assert vehicles[0]["registrationNumber"] == busy.registration_number
    assert vehicles[0]["hours"] == 6.0


def test_use_is_grouped_by_licence_category(school, reader):
    b_car = _car(school, category="B")
    a_car = _car(school, category="A")
    _lesson(school, b_car, hours=3)
    _lesson(school, a_car, hours=1)

    by_category = build_fleet_report(reader, today=TODAY)["byCategory"]

    assert [row["category"] for row in by_category] == ["B", "A"]
    assert by_category[0]["hours"] == 3.0


def test_a_car_that_drove_nothing_is_named_not_only_counted(school, reader):
    """Naming the idle cars is something somebody can act on; a count is not."""
    busy = _car(school)
    idle = _car(school)
    _lesson(school, busy, hours=2)

    report = build_fleet_report(reader, today=TODAY)

    assert [row["registrationNumber"] for row in report["idleVehicles"]] == [
        idle.registration_number
    ]


def test_a_retired_car_is_not_reported_as_idle(school, reader):
    _car(school, status=SchoolVehicleStatus.RETIRED)

    assert build_fleet_report(reader, today=TODAY)["idleVehicles"] == []


def test_cars_off_the_road_today_are_counted(school, reader):
    """Guards a real trap: `is_active` is a mirror of `status == ACTIVE`.

    `SchoolVehicle.save()` overwrites `is_active` on every write, so a report
    filtered on it reports zero cars in service forever.
    """

    _car(school)
    _car(school, status=SchoolVehicleStatus.SERVICE)
    _car(school, status=SchoolVehicleStatus.RETIRED)

    report = build_fleet_report(reader, today=TODAY)

    # The fleet is what the school still has: a retired car is not in it.
    assert report["vehicleCount"] == 2
    assert report["activeCount"] == 1
    assert report["inServiceCount"] == 1


def test_a_car_in_service_with_a_lapsed_paper_is_still_reported(school, reader):
    """The row this report exists for, and the one the is_active filter hid."""
    _car(
        school,
        status=SchoolVehicleStatus.SERVICE,
        inspection_valid_until=TODAY - timedelta(days=2),
    )

    documents = build_fleet_report(reader, today=TODAY)["expiringDocuments"]

    assert len(documents) == 1
    assert documents[0]["daysLeft"] == -2


def test_a_paper_expiring_inside_the_horizon_is_listed(school, reader):
    _car(school, inspection_valid_until=TODAY + timedelta(days=10))

    documents = build_fleet_report(reader, today=TODAY)["expiringDocuments"]

    assert len(documents) == 1
    assert documents[0]["document"] == "inspection"
    assert documents[0]["daysLeft"] == 10


def test_a_paper_that_already_lapsed_is_listed_first(school, reader):
    """The forward-looking list must not drop it exactly when it starts to matter."""
    _car(school, insurance_valid_until=TODAY + timedelta(days=20))
    _car(school, inspection_valid_until=TODAY - timedelta(days=3))

    documents = build_fleet_report(reader, today=TODAY)["expiringDocuments"]

    assert [row["daysLeft"] for row in documents] == [-3, 20]


def test_a_paper_valid_well_beyond_the_horizon_is_not_listed(school, reader):
    _car(school, inspection_valid_until=TODAY + timedelta(days=120))

    assert build_fleet_report(reader, today=TODAY)["expiringDocuments"] == []


def test_all_three_papers_of_one_car_are_reported_separately(school, reader):
    _car(
        school,
        inspection_valid_until=TODAY + timedelta(days=5),
        insurance_valid_until=TODAY + timedelta(days=6),
        autocasco_valid_until=TODAY + timedelta(days=7),
    )

    documents = build_fleet_report(reader, today=TODAY)["expiringDocuments"]

    assert [row["document"] for row in documents] == [
        "inspection",
        "insurance",
        "autocasco",
    ]


def test_the_questions_the_data_cannot_answer_are_named(school, reader):
    """Omitting them would imply every question the spec asked was answered."""
    unmeasurable = build_fleet_report(reader, today=TODAY)["unmeasurable"]

    assert [row["metric"] for row in unmeasurable] == [
        "VEHICLE_CANCELLATIONS",
        "SERVICE_COST",
        "COST_PER_HOUR",
    ]
    assert all(row["reason"] for row in unmeasurable)


def test_one_school_never_sees_another_schools_cars(school, reader):
    other = create_school("OSK Obok")
    _lesson(other, _car(other), hours=8)

    report = build_fleet_report(reader, today=TODAY)

    assert report["vehicleCount"] == 0
    assert report["totalHours"] == 0.0


def test_a_school_with_no_cars_reports_zeros_rather_than_failing(school, reader):
    report = build_fleet_report(reader, today=TODAY)

    assert report["vehicles"] == []
    assert report["byCategory"] == []
    assert report["expiringDocuments"] == []
    assert report["totalLessonCount"] == 0


def test_the_endpoint_answers_for_a_reader_of_vehicles(school):
    owner = create_user("fleet-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _lesson(school, _car(school), hours=2)
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/fleet/")

    assert response.status_code == 200
    body = response.json()
    assert body["windowDays"] == DEFAULT_WINDOW_DAYS
    assert body["totalHours"] == 2.0


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("fleet-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/fleet/")

    assert response.status_code in (403, 404)


def _lesson_in(school, branch, *, instructor=None):
    """A completed lesson and its car, both filed in ``branch``."""

    lesson = _lesson(school, _car(school, branch=branch), hours=2)
    lesson.branch = branch
    lesson.instructor = instructor
    lesson.save(update_fields=["branch", "instructor"])
    return lesson


def test_a_branch_reader_counts_the_cars_and_lessons_of_their_branches(school, reader):
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    _lesson_in(school, here)
    _lesson_in(school, elsewhere)
    _car(school, branch=elsewhere, inspection_valid_until=TODAY - timedelta(days=1))
    scoped = create_membership(
        create_user("fleet-branch-reader@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    scoped.branches.set([here])

    narrow = build_fleet_report(scoped, today=TODAY)
    wide = build_fleet_report(reader, today=TODAY)

    assert (narrow["vehicleCount"], wide["vehicleCount"]) == (1, 3)
    assert (narrow["totalHours"], wide["totalHours"]) == (2.0, 4.0)
    assert narrow["idleVehicles"] == []
    assert narrow["expiringDocuments"] == []
    assert len(wide["expiringDocuments"]) == 1


def test_an_instructor_reading_their_own_work_counts_only_their_lessons(school, reader):
    """The fleet stays the school's, as on the list; the hours are theirs alone."""

    own = create_membership(
        create_user("fleet-own-reader@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.OWN,
    )
    _lesson_in(school, None, instructor=own)
    _lesson_in(school, None)

    narrow = build_fleet_report(own, today=TODAY)
    wide = build_fleet_report(reader, today=TODAY)

    assert (narrow["vehicleCount"], wide["vehicleCount"]) == (2, 2)
    assert (narrow["totalLessonCount"], wide["totalLessonCount"]) == (1, 2)
    assert len(narrow["idleVehicles"]) == 1


def test_the_hub_tile_the_fleet_report_and_the_utilisation_list_count_the_same_cars(school, reader):
    used = _car(school)
    _car(school, status=SchoolVehicleStatus.SERVICE)
    retired = _car(school, status=SchoolVehicleStatus.RETIRED)
    _lesson(school, used, hours=2)
    _lesson(school, retired, hours=3)

    report = build_fleet_report(reader, today=TODAY)
    tile = get_school_dashboard_vehicles(reader, OWNER_WORK_PERMISSIONS)

    listed = len(report["vehicles"]) + len(report["idleVehicles"])
    assert tile["allCount"] == report["vehicleCount"] == listed == 2
    assert tile["retiredCount"] == 1


def test_a_retired_car_that_drove_is_left_out_of_the_utilisation_list(school, reader):
    retired = _car(school, status=SchoolVehicleStatus.RETIRED)
    _lesson(school, retired, hours=3)

    report = build_fleet_report(reader, today=TODAY)

    assert report["vehicles"] == []
    assert report["totalHours"] == 0


def test_a_branch_reader_hub_tile_counts_only_the_cars_of_their_branches(school, reader):
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    _car(school, branch=here)
    _car(school, branch=elsewhere)
    _car(school, branch=elsewhere)
    scoped = create_membership(
        create_user("fleet-branch-tile-reader@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    scoped.branches.set([here])

    narrow = get_school_dashboard_vehicles(scoped, OWNER_WORK_PERMISSIONS)["allCount"]
    wide = get_school_dashboard_vehicles(reader, OWNER_WORK_PERMISSIONS)["allCount"]

    assert (narrow, wide) == (1, 3)
