"""GET on a single school lesson (L26-MOB-I01).

The mobile instructor screen opens one lesson, so it needs the full lesson
payload for a single UUID rather than a page of the list. Scoping mirrors the
list (L26-SEC-03): a member who only teaches reads their own lessons, because
the payload carries the student's name, e-mail and phone.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db

DETAIL_URL = "/api/v1/schools/memberships/{school}/lessons/{lesson}/"


def _detail(user, school, lesson):
    client = authenticated_client(user)
    return client.get(DETAIL_URL.format(school=school.uuid, lesson=lesson.uuid))


def _manager(school, email="lesson-detail-manager@example.com"):
    return create_membership(
        create_user(email),
        school,
        MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )


def _second_instructor_lesson(school):
    """A lesson taught by a different instructor of the same school."""
    membership = create_membership(
        create_user("lesson-detail-other@example.com", last_name="Drugi"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )
    student = create_user("lesson-detail-other-student@example.com", last_name="Nowak")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
    )
    vehicle = create_vehicle(school, get_category("B"), brand="Skoda", model="Fabia")
    starts_at = get_next_available_lesson_start() + timedelta(days=1)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        vehicle=vehicle,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )


def test_instructor_reads_own_lesson_with_full_context():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    # QA-WEB-069: the registration number is what tells two same-model cars
    # apart, so it travels in the vehicle name a lesson shows, not only in the
    # fleet table.
    lesson.vehicle.registration_number = "WI 10001"
    lesson.vehicle.save(update_fields=["registration_number"])

    response = _detail(instructor_user, school, lesson)

    assert response.status_code == 200
    assert response.data["uuid"] == str(lesson.uuid)
    assert response.data["status"] == "scheduled"
    assert response.data["studentName"] == "Lena Kursantka"
    assert response.data["studentPhone"] == ""
    assert response.data["vehicleName"] == "Toyota Yaris · WI 10001"
    assert response.data["instructorName"] == "Adam Instruktor"


def test_manager_reads_a_lesson_taught_by_somebody_else():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = _manager(school)

    response = _detail(manager.user, school, lesson)

    assert response.status_code == 200
    assert response.data["uuid"] == str(lesson.uuid)


def test_instructor_cannot_read_a_colleagues_lesson():
    """Out of instructor scope is 404, not 403: a lesson the caller may not see
    must not be confirmed to exist either."""
    _student, instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    other_lesson = _second_instructor_lesson(school)

    response = _detail(instructor_user, school, other_lesson)

    assert response.status_code == 404


def test_lesson_of_another_school_is_not_reachable():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    other_school = create_school("OSK Obca")
    outsider = _manager(other_school, email="lesson-detail-outsider@example.com")

    response = _detail(outsider.user, other_school, lesson)

    assert response.status_code == 404


def test_membership_without_lesson_view_permission_is_rejected():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    clerk = create_membership(
        create_user("lesson-detail-clerk@example.com"),
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewStaff": True},
        position="Recepcja",
    )

    response = _detail(clerk.user, school, lesson)

    assert response.status_code == 403


def test_unauthenticated_request_is_rejected():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()

    response = APIClient().get(DETAIL_URL.format(school=school.uuid, lesson=lesson.uuid))

    assert response.status_code == 401
