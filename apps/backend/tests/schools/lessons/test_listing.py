from datetime import timedelta

import pytest

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingLessonTopic,
    SchoolVehicleStatus,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
    get_past_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_my_upcoming_lessons_returns_student_lessons():
    student, _instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()
    # QA-WEB-069: the registration number is what tells two same-model cars
    # apart, so it travels in the vehicle name a lesson shows, not only in the
    # fleet table.
    lesson.vehicle.registration_number = "WI 10001"
    lesson.vehicle.save(update_fields=["registration_number"])
    client = authenticated_client(student)

    response = client.get("/api/v1/schools/my-lessons/upcoming/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(lesson.uuid)
    assert response.data[0]["studentName"] == "Lena Kursantka"
    assert response.data[0]["vehicleName"] == "Toyota Yaris · WI 10001"
    assert response.data[0]["status"] == "scheduled"
    assert response.data[0]["topic"] == DrivingLessonTopic.GENERAL
    assert response.data[0]["topicLabel"] == "Praktyka ogólna"


def test_school_lessons_require_lesson_view_permission():
    user = create_user("lesson-no-permission@example.com")
    school = create_school("OSK Bez Uprawnień")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 403


def test_school_lessons_can_be_listed_by_instructor():
    # QA-WEB-011: `canComplete` also gates on the lesson having started, so
    # this fixture uses a past `starts_at` to keep asserting the true-branch
    # of that flag rather than accidentally covering the false-branch instead.
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "category": "B"},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(lesson.uuid)
    assert response.data["items"][0]["canComplete"] is True


def test_school_lessons_cannot_be_closed_before_they_start():
    """QA-WEB-011: closing a lesson from tomorrow was possible because the
    only gate checked was status, never time. `canComplete`/`canMarkNoShow`
    must answer False for a lesson that has not started yet, the same flags
    the web and mobile close actions render off."""
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "category": "B"},
    )

    assert response.status_code == 200
    assert response.data["items"][0]["uuid"] == str(lesson.uuid)
    assert response.data["items"][0]["canComplete"] is False
    assert response.data["items"][0]["canMarkNoShow"] is False


def test_school_lessons_can_be_filtered_by_course_enrollment():
    _student, instructor_user, school, _enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_student = create_user("lesson-filter-second-student@example.com")
    second_enrollment = CourseEnrollment.objects.create(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=first_lesson.starts_at.date(),
    )
    second_lesson = DrivingLesson.objects.create(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"enrollmentUuid": str(second_enrollment.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(second_lesson.uuid)
    assert response.data["items"][0]["courseEnrollmentUuid"] == str(second_enrollment.uuid)
    assert response.data["items"][0]["uuid"] != str(first_lesson.uuid)


def test_school_lessons_can_be_filtered_by_vehicle():
    # QA-WEB-007: the vehicle deactivation dialog names the lessons still
    # booked on a vehicle, which needs exactly this filter.
    _student, instructor_user, school, enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_vehicle = create_vehicle(school, first_lesson.category, brand="Skoda", model="Fabia")
    second_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=second_vehicle,
        category=first_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"vehicleUuid": str(second_vehicle.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(second_lesson.uuid)
    assert response.data["items"][0]["vehicleUuid"] == str(second_vehicle.uuid)
    assert response.data["items"][0]["uuid"] != str(first_lesson.uuid)


def test_school_lessons_vehicle_filter_from_another_school_returns_nothing():
    # A vehicle UUID from outside the requested school must not leak that
    # school's lessons, nor error: the queryset is already school-scoped
    # before this filter runs, so an unrelated UUID simply matches nothing.
    _student, instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    other_school = create_school("OSK Inna Szkoła")
    other_vehicle = create_vehicle(other_school, get_category("B"))
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"vehicleUuid": str(other_vehicle.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_school_lessons_vehicle_filter_rejects_a_malformed_uuid():
    _student, instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"vehicleUuid": "not-a-uuid"},
    )

    assert response.status_code == 400
    assert "vehicleUuid" in response.data


def test_school_lessons_do_not_flag_a_lesson_on_an_active_vehicle():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 200
    assert response.data["items"][0]["uuid"] == str(lesson.uuid)
    assert response.data["items"][0]["vehicleUnavailable"] is False


@pytest.mark.parametrize("status", [SchoolVehicleStatus.SERVICE, SchoolVehicleStatus.RETIRED])
def test_school_lessons_flag_a_lesson_left_on_a_vehicle_pulled_from_service(status):
    # QA-WEB-071: taking a vehicle out of service or retiring it never touches
    # the lessons already booked on it, so the listing must flag them instead,
    # since nothing else in the product does.
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.vehicle.status = status
    lesson.vehicle.save(update_fields=["status"])
    client = authenticated_client(instructor_user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 200
    assert response.data["items"][0]["uuid"] == str(lesson.uuid)
    assert response.data["items"][0]["vehicleUnavailable"] is True


def test_school_lessons_denied_for_a_vehicle_only_membership():
    # QA-WEB-007: the deactivation dialog trusts the fleet page's own
    # `scheduledLessonsCount` as the headline number and only tries to name the
    # lessons on top of it, because `canManageVehicles` is not one of the
    # `lessons:view` capability keys. A membership holding only that permission
    # must be refused here, not handed an emptied-out lesson list.
    _student, _instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    vehicle_manager = create_user("lesson-vehicle-manager@example.com")
    create_membership(vehicle_manager, school, {"canManageVehicles": True})
    client = authenticated_client(vehicle_manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 403


def test_school_lessons_return_paginated_response():
    _student, instructor_user, school, enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "limit": 1, "offset": 1},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["uuid"] == str(second_lesson.uuid)
