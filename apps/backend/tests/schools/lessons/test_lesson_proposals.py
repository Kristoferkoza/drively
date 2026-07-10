from datetime import date, timedelta
from decimal import Decimal
from io import StringIO

import pytest
from django.core.management import call_command
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lessons import expire_unconfirmed_lesson_proposals
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_school,
    create_user,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _create_lesson_proposal_fixture():
    manager = create_user("lesson-proposal-manager@example.com")
    student = create_user(
        "lesson-proposal-student@example.com",
        first_name="Julia",
        last_name="Nowak",
    )
    instructor_user = create_user(
        "lesson-proposal-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    school = create_school("OSK Propozycje Jazd")
    create_weekly_availability(school)
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        instructor_name="Adam Instruktor",
        started_at=date(2026, 1, 10),
    )
    return manager, student, school, enrollment, instructor, vehicle, category


def _create_proposed_lesson(*, starts_at=None):
    _manager, _student, school, enrollment, instructor, vehicle, category = (
        _create_lesson_proposal_fixture()
    )
    starts_at = starts_at or get_next_available_lesson_start(days_ahead=3)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("1.50"),
    )
    return lesson, enrollment, instructor


def test_school_lesson_can_be_proposed_to_student():
    manager, student, school, enrollment, instructor, vehicle, _category = (
        _create_lesson_proposal_fixture()
    )
    starts_at = get_next_available_lesson_start(days_ahead=3)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "requiresStudentConfirmation": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "proposed"
    assert response.data["requiresStudentConfirmation"] is True
    assert response.data["confirmationDeadlineAt"] is not None
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_PROPOSED,
        action_url=f"/moje-kursy/{enrollment.uuid}",
    ).exists()
    assert UserNotification.objects.filter(
        user=instructor.user,
        type=UserNotificationType.LESSON_PROPOSED,
    ).exists()


def test_school_cannot_propose_lesson_without_confirmation_window():
    manager, _student, school, enrollment, instructor, vehicle, _category = (
        _create_lesson_proposal_fixture()
    )
    starts_at = timezone.now() + timedelta(hours=20)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "requiresStudentConfirmation": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert not DrivingLesson.objects.filter(enrollment=enrollment).exists()


def test_student_can_accept_lesson_proposal():
    lesson, enrollment, instructor = _create_proposed_lesson()

    client = APIClient()
    client.force_authenticate(user=enrollment.user)
    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/response/",
        {"accepted": True},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "scheduled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert enrollment.next_lesson_at == lesson.starts_at
    assert UserNotification.objects.filter(
        user=instructor.user,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()


def test_student_can_decline_lesson_proposal():
    lesson, enrollment, instructor = _create_proposed_lesson()

    client = APIClient()
    client.force_authenticate(user=enrollment.user)
    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/response/",
        {"accepted": False},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Kursant odrzucił zaproponowany termin."
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=instructor.user,
        type=UserNotificationType.LESSON_CANCELLED,
    ).exists()


def test_unconfirmed_lesson_proposal_expires_before_start():
    starts_at = timezone.now() + timedelta(hours=20)
    lesson, enrollment, instructor = _create_proposed_lesson(starts_at=starts_at)

    expired = expire_unconfirmed_lesson_proposals(now=timezone.now())

    assert [item.uuid for item in expired] == [lesson.uuid]
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.EXPIRED
    assert enrollment.next_lesson_at is None
    assert "nie została potwierdzona" in lesson.cancellation_reason
    assert UserNotification.objects.filter(
        user=enrollment.user,
        type=UserNotificationType.LESSON_PROPOSAL_EXPIRED,
    ).exists()
    assert UserNotification.objects.filter(
        user=instructor.user,
        type=UserNotificationType.LESSON_PROPOSAL_EXPIRED,
    ).exists()


def test_late_lesson_proposal_response_persists_expiration():
    starts_at = timezone.now() + timedelta(hours=20)
    lesson, enrollment, _instructor = _create_proposed_lesson(starts_at=starts_at)

    client = APIClient()
    client.force_authenticate(user=enrollment.user)
    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/lessons/{lesson.uuid}/response/",
        {"accepted": True},
        format="json",
    )

    assert response.status_code == 400
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.EXPIRED


def test_proposed_lesson_cannot_be_completed():
    lesson, enrollment, _instructor = _create_proposed_lesson()
    manager_membership = (
        SchoolStaffMembership.objects.filter(
            school=enrollment.school,
        )
        .exclude(
            user=enrollment.user,
        )
        .filter(
            permissions__canManageLessons=True,
        )
        .first()
    )

    client = APIClient()
    client.force_authenticate(user=manager_membership.user)
    response = client.post(
        f"/api/v1/schools/memberships/{enrollment.school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Lekcja odbyła się."},
        format="json",
    )

    assert response.status_code == 400
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.PROPOSED


def test_expire_lesson_proposals_management_command():
    starts_at = timezone.now() + timedelta(hours=20)
    lesson, _enrollment, _instructor = _create_proposed_lesson(starts_at=starts_at)
    stdout = StringIO()

    call_command("expire_lesson_proposals", stdout=stdout)

    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.EXPIRED
    assert "Expired 1 lesson proposal(s)." in stdout.getvalue()
