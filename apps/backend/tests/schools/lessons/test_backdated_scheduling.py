"""API-level tests for recording a driving lesson that already happened
(QA-WEB-010), through `POST /lessons/backdated/`."""

from datetime import date, datetime, time as dtime, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import CourseEnrollment
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
)

pytestmark = pytest.mark.django_db


def _past_weekday_lesson_start(days_ago=3):
    target_date = timezone.localdate() - timedelta(days=days_ago)
    while target_date.weekday() >= 5:
        target_date -= timedelta(days=1)
    return timezone.make_aware(datetime.combine(target_date, dtime(10, 0)))


def _future_weekday_lesson_start(days_ahead=2):
    target_date = timezone.localdate() + timedelta(days=days_ahead)
    while target_date.weekday() >= 5:
        target_date += timedelta(days=1)
    return timezone.make_aware(datetime.combine(target_date, dtime(10, 0)))


def test_backdated_lesson_can_be_recorded_by_manager():
    manager = create_user("backdated-manager@example.com")
    student = create_user("backdated-student@example.com")
    instructor_user = create_user("backdated-instructor@example.com")
    school = create_school("OSK Zapis Wsteczny")
    create_weekly_availability(school)
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/backdated/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": ends_at.isoformat(),
            "completionNote": "Jazda odbyła się, wpis dodany później.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "completed"
    assert response.data["completionNote"] == "Jazda odbyła się, wpis dodany później."
    assert response.data["scheduledBackdatedAt"] is not None
    assert response.data["scheduledBackdatedByName"] == manager.email

    documentation_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{response.data['uuid']}/documentation/",
    )
    assert documentation_response.status_code == 200
    official_entry = documentation_response.data["officialEntry"]
    assert official_entry["status"] == "completed"
    assert official_entry["scheduledBackdated"] is True
    assert official_entry["scheduledBackdatedAt"] is not None


def test_backdated_lesson_rejects_future_starts_at():
    """QA-WEB-011: this endpoint must refuse a future `startsAt` too, not
    only accept a past one - it removes the ordinary "only future" bound
    entirely, so nothing else on this path would otherwise stop a lesson
    that has not happened yet from being marked COMPLETED."""
    manager = create_user("backdated-future-manager@example.com")
    student = create_user("backdated-future-student@example.com")
    instructor_user = create_user("backdated-future-instructor@example.com")
    school = create_school("OSK Zapis Wsteczny Przyszlosc")
    create_weekly_availability(school)
    category = get_category("B")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = _future_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/backdated/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": ends_at.isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert "startsAt" in response.data


def test_backdated_lesson_forbidden_without_can_manage_lessons():
    instructor_user = create_user("backdated-instructor-only@example.com")
    student = create_user("backdated-only-student@example.com")
    school = create_school("OSK Zapis Wsteczny Bez Uprawnien")
    create_weekly_availability(school)
    category = get_category("B")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = _past_weekday_lesson_start()
    ends_at = starts_at + timedelta(minutes=90)

    client = authenticated_client(instructor_user)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/backdated/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": ends_at.isoformat(),
        },
        format="json",
    )

    assert response.status_code == 403
