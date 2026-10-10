from datetime import date, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    InstructorAvailabilitySlot,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _create_slot_fixture():
    manager = create_user("slot-manager@example.com")
    student = create_user("slot-student@example.com")
    instructor_user = create_user("slot-instructor@example.com")
    school = create_school("OSK Sloty Lekcji")
    create_weekly_availability(school, start=time(9, 0), end=time(14, 0))
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        instructor,
        start=time(9, 0),
        end=time(14, 0),
    )
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    return manager, instructor_user, school, enrollment, instructor, vehicle, category


def test_school_lesson_available_slots_skip_scheduled_instructor_lessons():
    manager, _instructor_user, school, enrollment, instructor, vehicle, category = (
        _create_slot_fixture()
    )
    starts_at = get_next_available_lesson_start(days_ahead=2).replace(
        hour=10,
        minute=0,
        second=0,
        microsecond=0,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=1),
        practice_units=1,
    )

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["days"][0]["date"] == starts_at.date().isoformat()
    slot_labels = [item["startTime"] for item in response.data["days"][0]["slots"]]
    assert "09:00" not in slot_labels
    assert "10:30" not in slot_labels
    assert "11:00" in slot_labels
    assert "12:30" in slot_labels


def test_school_lesson_available_slots_skip_scheduled_vehicle_lessons_when_vehicle_selected():
    manager, _instructor_user, school, _enrollment, instructor, vehicle, category = (
        _create_slot_fixture()
    )
    other_student = create_user("slot-vehicle-student@example.com")
    other_enrollment = create_enrollment(
        user=other_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_instructor = create_membership(
        create_user("slot-vehicle-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        other_instructor,
        start=time(9, 0),
        end=time(14, 0),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2).replace(
        hour=10,
        minute=0,
        second=0,
        microsecond=0,
    )
    create_driving_lesson(
        enrollment=other_enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=1),
        practice_units=1,
    )

    client = authenticated_client(manager)
    base_params = {
        "instructorUuid": str(instructor.user.uuid),
        "dateFrom": starts_at.date().isoformat(),
        "dateTo": starts_at.date().isoformat(),
        "durationMinutes": 90,
        "stepMinutes": 30,
    }
    response_without_vehicle = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        base_params,
    )
    response_with_vehicle = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        base_params | {"vehicleUuid": str(vehicle.uuid)},
    )

    assert response_without_vehicle.status_code == 200
    assert response_with_vehicle.status_code == 200
    assert response_with_vehicle.data["vehicleUuid"] == str(vehicle.uuid)
    labels_without_vehicle = [
        item["startTime"] for item in response_without_vehicle.data["days"][0]["slots"]
    ]
    labels_with_vehicle = [
        item["startTime"] for item in response_with_vehicle.data["days"][0]["slots"]
    ]
    assert "09:00" in labels_without_vehicle
    assert "10:30" in labels_without_vehicle
    assert "09:00" not in labels_with_vehicle
    assert "10:30" not in labels_with_vehicle
    assert "11:00" in labels_with_vehicle


def test_school_lesson_available_slots_skip_scheduled_student_lessons_when_source_selected():
    manager, _instructor_user, school, enrollment, instructor, vehicle, category = (
        _create_slot_fixture()
    )
    # Past the first eight hours the cap is three, so an hour booked plus the 90
    # minutes asked for still fit and only the overlap is taken away.
    enrollment.practice_done = 10
    enrollment.save(update_fields=["practice_done"])
    other_instructor = create_membership(
        create_user("slot-student-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        other_instructor,
        start=time(9, 0),
        end=time(14, 0),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2).replace(
        hour=10,
        minute=0,
        second=0,
        microsecond=0,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=vehicle,
        category=category,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=1),
        practice_units=1,
    )

    client = authenticated_client(manager)
    base_params = {
        "instructorUuid": str(instructor.user.uuid),
        "dateFrom": starts_at.date().isoformat(),
        "dateTo": starts_at.date().isoformat(),
        "durationMinutes": 90,
        "stepMinutes": 30,
    }
    response_without_source = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        base_params,
    )
    response_with_source = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        base_params | {"enrollmentUuid": str(enrollment.uuid)},
    )

    assert response_without_source.status_code == 200
    assert response_with_source.status_code == 200
    assert response_with_source.data["enrollmentUuid"] == str(enrollment.uuid)
    labels_without_source = [
        item["startTime"] for item in response_without_source.data["days"][0]["slots"]
    ]
    labels_with_source = [
        item["startTime"] for item in response_with_source.data["days"][0]["slots"]
    ]
    assert "09:00" in labels_without_source
    assert "10:30" in labels_without_source
    assert "09:00" not in labels_with_source
    assert "10:30" not in labels_with_source
    assert "11:00" in labels_with_source


def test_school_lesson_available_slots_respect_instructor_vacation():
    manager, _instructor_user, school, _enrollment, instructor, _vehicle, _category = (
        _create_slot_fixture()
    )
    target_date = timezone.localdate(get_next_available_lesson_start(days_ahead=3))
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=target_date,
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Urlop",
    )

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["days"] == [
        {
            "date": target_date.isoformat(),
            "weekday": target_date.weekday(),
            "slots": [],
            "schoolClosed": False,
            "closureNote": "",
            "dailyLimitReached": False,
        }
    ]


def test_school_lesson_available_slots_ignore_school_hours():
    manager = create_user("slot-soft-manager@example.com")
    student = create_user("slot-soft-student@example.com")
    instructor_user = create_user("slot-soft-instructor@example.com")
    school = create_school("OSK Sloty Miekkie")
    # School hours 09:00-14:00, instructor available wider 09:00-18:00.
    create_weekly_availability(school, start=time(9, 0), end=time(14, 0))
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor, start=time(9, 0), end=time(18, 0))
    create_vehicle(school, category)
    create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    target = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": target.date().isoformat(),
            "dateTo": target.date().isoformat(),
            "durationMinutes": 90,
            "stepMinutes": 30,
        },
    )

    assert response.status_code == 200
    slot_labels = [item["startTime"] for item in response.data["days"][0]["slots"]]
    # 15:00 is outside school hours (09-14) but inside instructor hours (09-18).
    assert "15:00" in slot_labels


def test_instructor_can_only_fetch_own_available_slots_without_lesson_management_permission():
    _manager, instructor_user, school, _enrollment, instructor, _vehicle, _category = (
        _create_slot_fixture()
    )
    other_instructor = create_membership(
        create_user("slot-other-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, other_instructor)
    target_date = timezone.localdate(get_next_available_lesson_start(days_ahead=2))

    client = authenticated_client(instructor_user)
    own_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )
    other_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(other_instructor.user.uuid),
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )

    assert own_response.status_code == 200
    assert other_response.status_code == 403


def _slot_day(client, school, instructor, day, **extra):
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": day.isoformat(),
            "dateTo": day.isoformat(),
            "durationMinutes": 60,
            "stepMinutes": 30,
            **extra,
        },
    )
    assert response.status_code == 200
    return response.data["days"][0]


def test_free_hours_offer_nothing_on_a_day_the_learner_is_at_the_daily_cap():
    """Two hours in the first eight is the § 11 cap, so a third is never suggested."""
    manager, _instructor_user, school, enrollment, instructor, vehicle, category = (
        _create_slot_fixture()
    )
    day_start = get_next_available_lesson_start(days_ahead=2)
    for hour in (9, 10):
        starts_at = day_start.replace(hour=hour)
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=starts_at,
            ends_at=starts_at + timedelta(hours=1),
            practice_units=1,
        )
    client = authenticated_client(manager)

    for_learner = _slot_day(
        client, school, instructor, day_start.date(), enrollmentUuid=str(enrollment.uuid)
    )
    for_anyone = _slot_day(client, school, instructor, day_start.date())

    assert for_learner["slots"] == []
    assert for_learner["dailyLimitReached"] is True
    assert for_anyone["slots"] != []
    assert for_anyone["dailyLimitReached"] is False


def test_free_hours_skip_and_mark_a_school_closure():
    manager, _instructor_user, school, _enrollment, instructor, _vehicle, _category = (
        _create_slot_fixture()
    )
    day = get_next_available_lesson_start(days_ahead=2).date()
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=day,
        starts_at=time(9, 0),
        ends_at=time(14, 0),
        is_available=False,
        note="Dzień szkoły",
    )

    closed = _slot_day(authenticated_client(manager), school, instructor, day)

    assert closed["slots"] == []
    assert closed["schoolClosed"] is True
    assert closed["closureNote"] == "Dzień szkoły"
