from datetime import date, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.user_calendar import build_user_calendar_range
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _create_multi_role_fixture():
    # Viewer teaches at school A and learns at school B.
    viewer = create_user("multi-role@example.com", first_name="Olga", last_name="Wielorola")
    other_instructor_user = create_user(
        "other-instructor@example.com", first_name="Piotr", last_name="Inny"
    )
    teach_student = create_user("taught-student@example.com")
    learn_instructor_user = create_user("teaches-viewer@example.com")

    school_a = create_school("OSK A")
    school_b = create_school("OSK B")
    category = get_category("B")

    viewer_membership = SchoolStaffMembership.objects.create(
        user=viewer,
        school=school_a,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_membership = SchoolStaffMembership.objects.create(
        user=other_instructor_user,
        school=school_a,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    learn_membership = SchoolStaffMembership.objects.create(
        user=learn_instructor_user,
        school=school_b,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school_a, start=time(8, 0), end=time(16, 0))
    create_weekly_availability(school_b, start=time(8, 0), end=time(16, 0))

    start = get_next_available_lesson_start(days_ahead=3)
    target_date = start.date()

    vehicle_a = SchoolVehicle.objects.create(
        school=school_a, license_category=category, brand="Toyota", model="Yaris", year=2025
    )
    vehicle_b = SchoolVehicle.objects.create(
        school=school_b, license_category=category, brand="Skoda", model="Fabia", year=2025
    )

    # Enrollment of someone the viewer teaches at school A.
    taught_enrollment = CourseEnrollment.objects.create(
        user=teach_student,
        school=school_a,
        category="B",
        course_label="Kurs A",
        status="ACTIVE",
        assigned_instructor=viewer_membership,
        started_at=date(2026, 1, 10),
        practice_done=4,
        practice_required=30,
    )
    taught_lesson = DrivingLesson.objects.create(
        enrollment=taught_enrollment,
        school=school_a,
        instructor=viewer_membership,
        vehicle=vehicle_a,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=start,
        ends_at=start + timedelta(minutes=90),
        practice_units=1.5,
    )
    # A lesson taught by the OTHER instructor at school A (must not appear).
    other_enrollment = CourseEnrollment.objects.create(
        user=create_user("other-student@example.com"),
        school=school_a,
        category="B",
        course_label="Kurs A2",
        status="ACTIVE",
        assigned_instructor=other_membership,
        started_at=date(2026, 1, 10),
        practice_done=0,
        practice_required=30,
    )
    other_lesson = DrivingLesson.objects.create(
        enrollment=other_enrollment,
        school=school_a,
        instructor=other_membership,
        vehicle=vehicle_a,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=start + timedelta(hours=2),
        ends_at=start + timedelta(hours=3, minutes=30),
        practice_units=1.5,
    )
    # Viewer's OWN learner enrollment + lesson at school B.
    learner_enrollment = CourseEnrollment.objects.create(
        user=viewer,
        school=school_b,
        category="B",
        course_label="Mój kurs B",
        status="ACTIVE",
        assigned_instructor=learn_membership,
        started_at=date(2026, 2, 1),
        practice_done=2,
        practice_required=30,
    )
    learner_lesson = DrivingLesson.objects.create(
        enrollment=learner_enrollment,
        school=school_b,
        instructor=learn_membership,
        vehicle=vehicle_b,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=start + timedelta(days=1),
        ends_at=start + timedelta(days=1, minutes=90),
        practice_units=1.5,
    )
    return {
        "viewer": viewer,
        "target_date": target_date,
        "taught_lesson": taught_lesson,
        "other_lesson": other_lesson,
        "learner_lesson": learner_lesson,
        "school_a": school_a,
        "school_b": school_b,
    }


def test_aggregates_own_student_and_instructor_lessons():
    data = _create_multi_role_fixture()
    date_from = data["target_date"]
    date_to = date_from + timedelta(days=7)

    payload = build_user_calendar_range(user=data["viewer"], date_from=date_from, date_to=date_to)

    by_uuid = {e["uuid"]: e for e in payload["events"]}
    assert str(data["taught_lesson"].uuid) in by_uuid
    assert str(data["learner_lesson"].uuid) in by_uuid
    # Other instructor's lesson is never the viewer's event.
    assert str(data["other_lesson"].uuid) not in by_uuid

    taught = by_uuid[str(data["taught_lesson"].uuid)]
    assert taught["type"] == "instructor_lesson"
    assert taught["roleLabel"] == "Instruktor"
    assert taught["schoolName"] == "OSK A"
    assert taught["manageable"] is True
    assert taught["sourceContextKind"] == "school"

    learner = by_uuid[str(data["learner_lesson"].uuid)]
    assert learner["type"] == "student_lesson"
    assert learner["roleLabel"] == "Kursant"
    assert learner["schoolName"] == "OSK B"
    assert learner["manageable"] is False
    assert learner["sourceContextKind"] == "course"


def test_legend_marks_busy_layers_visible_and_optional_hidden():
    data = _create_multi_role_fixture()
    date_from = data["target_date"]
    payload = build_user_calendar_range(
        user=data["viewer"], date_from=date_from, date_to=date_from + timedelta(days=7)
    )
    legend = {item["type"]: item for item in payload["legend"]}
    assert legend["student_lesson"]["defaultHidden"] is False
    assert legend["instructor_lesson"]["defaultHidden"] is False
    # Legend only lists types that actually occur in this fixture: the viewer
    # teaches (instructor_lesson) and learns (student_lesson). Weekly school
    # hours are no longer emitted as a calendar layer.
    assert set(legend) == {"student_lesson", "instructor_lesson"}


def test_empty_user_returns_empty_payload():
    user = create_user("nobody@example.com")
    today = timezone.localdate()
    payload = build_user_calendar_range(
        user=user, date_from=today, date_to=today + timedelta(days=7)
    )
    assert payload["events"] == []
    assert payload["legend"] == []


def test_cancelled_instructor_lesson_excluded():
    # A CANCELLED lesson the viewer teaches must not appear in the user calendar
    # (matches the student side's STUDENT_CALENDAR_LESSON_STATUSES filter).
    data = _create_multi_role_fixture()
    viewer = data["viewer"]
    date_from = data["target_date"]
    date_to = date_from + timedelta(days=7)

    # Retrieve the viewer's membership at school A to create a cancelled lesson.
    viewer_membership = SchoolStaffMembership.objects.get(user=viewer, school=data["school_a"])
    category = get_category("B")
    vehicle = SchoolVehicle.objects.filter(school=data["school_a"]).first()
    start = get_next_available_lesson_start(days_ahead=4)

    cancelled_student = create_user("cancelled-student@example.com")
    cancelled_enrollment = CourseEnrollment.objects.create(
        user=cancelled_student,
        school=data["school_a"],
        category="B",
        course_label="Kurs anulowany",
        status="ACTIVE",
        assigned_instructor=viewer_membership,
        started_at=date(2026, 1, 15),
        practice_done=0,
        practice_required=30,
    )
    cancelled_lesson = DrivingLesson.objects.create(
        enrollment=cancelled_enrollment,
        school=data["school_a"],
        instructor=viewer_membership,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=start,
        ends_at=start + timedelta(minutes=90),
        practice_units=1.5,
    )

    payload = build_user_calendar_range(user=viewer, date_from=date_from, date_to=date_to)
    event_uuids = {e["uuid"] for e in payload["events"]}
    assert (
        str(cancelled_lesson.uuid) not in event_uuids
    ), "Cancelled instructor lesson must be excluded from user calendar"


def test_endpoint_requires_authentication():
    client = APIClient()
    response = client.get("/api/v1/schools/calendar/range/")
    assert response.status_code == 401


def test_endpoint_returns_own_aggregated_events():
    data = _create_multi_role_fixture()
    client = authenticated_client(data["viewer"])
    response = client.get(
        "/api/v1/schools/calendar/range/",
        {
            "dateFrom": data["target_date"].isoformat(),
            "dateTo": (data["target_date"] + timedelta(days=7)).isoformat(),
        },
    )
    assert response.status_code == 200
    uuids = {event["uuid"] for event in response.data["events"]}
    assert str(data["taught_lesson"].uuid) in uuids
    assert str(data["learner_lesson"].uuid) in uuids
    assert str(data["other_lesson"].uuid) not in uuids
    roles = {event["uuid"]: event["roleLabel"] for event in response.data["events"]}
    assert roles[str(data["taught_lesson"].uuid)] == "Instruktor"
    assert roles[str(data["learner_lesson"].uuid)] == "Kursant"
