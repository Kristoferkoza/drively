from datetime import timedelta

import pytest

from apps.schools.models import (
    DrivingLessonStatus,
    DrivingLessonTopic,
    SchoolVehicleStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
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
    # The registration number is what tells two same-model cars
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
    # `canComplete` also gates on the lesson having started, so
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
    """`canComplete` and `canMarkNoShow` answer False before the lesson starts; the web and mobile
    close actions render off them.
    """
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
    second_enrollment = create_enrollment(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=first_lesson.starts_at.date(),
    )
    second_lesson = create_driving_lesson(
        enrollment=second_enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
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
    # The vehicle deactivation dialog names the lessons still
    # booked on a vehicle, which needs exactly this filter.
    _student, instructor_user, school, enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    second_vehicle = create_vehicle(school, first_lesson.category, brand="Skoda", model="Fabia")
    second_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=second_vehicle,
        category=first_lesson.category,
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


def test_school_lessons_vehicle_filter_counts_lessons_beyond_the_page():
    # The retirement dialog reads this total to say how many of a vehicle's lessons it shows.
    _student, instructor_user, school, enrollment, instructor, first_lesson = (
        create_lesson_fixture()
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
        starts_at=first_lesson.starts_at + timedelta(days=1),
        ends_at=first_lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )

    response = authenticated_client(instructor_user).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"vehicleUuid": str(first_lesson.vehicle.uuid), "limit": 1},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert len(response.data["items"]) == 1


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
    # Taking a vehicle out of service or retiring it never touches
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
    # `canManageVehicles` is not a `lessons:view` key, so a vehicle manager is refused here rather
    # than handed an empty list; the dialog trusts the fleet page's own count.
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
    second_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=first_lesson.vehicle,
        category=first_lesson.category,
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


def _colleague_with_a_lesson(school, enrollment, lesson, email):
    colleague_user = create_user(email)
    colleague = create_membership(colleague_user, school, INSTRUCTOR_WORK_PERMISSIONS)
    colleague_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=colleague,
        vehicle=lesson.vehicle,
        category=lesson.category,
        starts_at=lesson.starts_at + timedelta(days=1),
        ends_at=lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    return colleague_user, colleague_lesson


def test_school_lessons_can_be_filtered_by_instructor():
    _student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    colleague_user, colleague_lesson = _colleague_with_a_lesson(
        school, enrollment, lesson, "lessons-filter-colleague@example.com"
    )
    manager = create_user("lessons-filter-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"instructorUuid": str(colleague_user.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(colleague_lesson.uuid)


def test_school_lessons_instructor_filter_never_widens_own_scope():
    # A teach-only member sees their own lessons; naming a colleague must not reach theirs.
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    colleague_user, _colleague_lesson = _colleague_with_a_lesson(
        school, enrollment, lesson, "lessons-filter-scope-colleague@example.com"
    )

    response = authenticated_client(instructor_user).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"instructorUuid": str(colleague_user.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_school_lessons_instructor_filter_from_another_school_returns_nothing():
    _student, _instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    other_school = create_school("OSK Inna Szkoła")
    stranger = create_user("lessons-filter-stranger@example.com")
    create_membership(stranger, other_school, INSTRUCTOR_WORK_PERMISSIONS)
    manager = create_user("lessons-filter-other-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"instructorUuid": str(stranger.uuid)},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


@pytest.mark.parametrize("param", ["enrollmentUuid", "drivingHourBalanceUuid", "instructorUuid"])
def test_school_lessons_identifier_filters_reject_a_malformed_uuid(param):
    _student, instructor_user, school, _enrollment, _instructor, _lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {param: "not-a-uuid"},
    )

    assert response.status_code == 400
    assert param in response.data


def test_school_lessons_history_starts_with_the_newest_and_the_queues_stay_in_time_order():
    _student, instructor_user, school, enrollment, instructor, upcoming = create_lesson_fixture()
    upcoming_later = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=upcoming.vehicle,
        category=upcoming.category,
        starts_at=upcoming.starts_at + timedelta(days=1),
        ends_at=upcoming.ends_at + timedelta(days=1),
        practice_units=2,
    )
    # Scheduled and over, so each one is both history and awaiting settlement.
    past = [
        create_driving_lesson(
            enrollment=enrollment,
            school=school,
            instructor=instructor,
            vehicle=upcoming.vehicle,
            category=upcoming.category,
            starts_at=get_past_lesson_start(hours_ago=24 * days),
            ends_at=get_past_lesson_start(hours_ago=24 * days) + timedelta(minutes=90),
            practice_units=2,
        )
        for days in (3, 2, 1)
    ]
    cancelled_ahead = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=upcoming.vehicle,
        category=upcoming.category,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=upcoming.starts_at + timedelta(days=30),
        ends_at=upcoming.ends_at + timedelta(days=30),
        practice_units=2,
    )
    client = authenticated_client(instructor_user)
    url = f"/api/v1/schools/memberships/{school.uuid}/lessons/"

    def uuids(params):
        response = client.get(url, params)
        assert response.status_code == 200
        return [item["uuid"] for item in response.data["items"]]

    newest, middle, oldest = str(past[2].uuid), str(past[1].uuid), str(past[0].uuid)
    assert uuids({"scope": "past", "limit": 2, "offset": 0}) == [newest, middle]
    # A lesson cancelled for a later date is history too, after what already happened.
    assert uuids({"scope": "past", "limit": 2, "offset": 2}) == [oldest, str(cancelled_ahead.uuid)]
    assert uuids({"scope": "settlement", "limit": 10, "offset": 0}) == [oldest, middle, newest]
    assert uuids({"status": "SCHEDULED", "scope": "upcoming", "limit": 10}) == [
        str(upcoming.uuid),
        str(upcoming_later.uuid),
    ]
