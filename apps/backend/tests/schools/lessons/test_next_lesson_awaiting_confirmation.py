from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import CourseEnrollment, DrivingLesson, DrivingLessonStatus
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db


def _create_enrollment_fixture():
    student = create_user(
        "next-lesson-student@example.com",
        first_name="Kasia",
        last_name="Kowalska",
    )
    instructor_user = create_user(
        "next-lesson-instructor@example.com",
        first_name="Piotr",
        last_name="Instruktor",
    )
    school = create_school("OSK Nastepna Jazda")
    category = get_category("B")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    vehicle = create_vehicle(school, category)
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        instructor_name="Piotr Instruktor",
        started_at=date(2026, 1, 10),
        practice_done=4,
        practice_required=30,
    )
    return student, enrollment, instructor, vehicle, category


def test_next_lesson_surfaces_a_past_unclosed_scheduled_lesson():
    # QA-WEB-014: /moje-kursy and /strona-glowna read nextLesson through the
    # same query as /kalendarz. Before this fix, a SCHEDULED lesson the
    # school had not closed dropped out the moment its `endsAt` passed, so
    # the learner saw "no lesson" instead of the one actually awaiting the
    # school's decision.
    student, enrollment, instructor, vehicle, category = _create_enrollment_fixture()
    past_start = timezone.now() - timedelta(days=2)
    past_end = past_start + timedelta(hours=1)
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=past_start,
        ends_at=past_end,
        practice_units=1,
    )

    client = authenticated_client(student)

    list_response = client.get("/api/v1/schools/my-courses/")
    assert list_response.status_code == 200
    [course] = list_response.data
    assert course["nextLesson"]["uuid"] == str(lesson.uuid)
    assert course["nextLesson"]["status"] == "scheduled"
    assert course["nextLessonAwaitingSchoolConfirmation"] is True

    detail_response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")
    assert detail_response.status_code == 200
    assert detail_response.data["nextLesson"]["uuid"] == str(lesson.uuid)
    assert detail_response.data["nextLessonAwaitingSchoolConfirmation"] is True


def test_next_lesson_prefers_the_unclosed_past_lesson_over_a_future_one():
    # An unresolved past lesson is more urgent than a normally scheduled
    # future one, and it necessarily sorts first by starts_at anyway.
    student, enrollment, instructor, vehicle, category = _create_enrollment_fixture()
    past_start = timezone.now() - timedelta(days=1)
    past_lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=past_start,
        ends_at=past_start + timedelta(hours=1),
        practice_units=1,
    )
    future_start = timezone.now() + timedelta(days=3)
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=future_start,
        ends_at=future_start + timedelta(hours=1),
        practice_units=1,
    )

    client = authenticated_client(student)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["nextLesson"]["uuid"] == str(past_lesson.uuid)
    assert response.data["nextLessonAwaitingSchoolConfirmation"] is True


def test_next_lesson_still_expires_an_unconfirmed_past_proposal():
    # A PROPOSED lesson nobody confirmed is genuinely stale once its window
    # passed; only SCHEDULED (already confirmed) lessons get the new grace.
    student, enrollment, instructor, vehicle, category = _create_enrollment_fixture()
    past_start = timezone.now() - timedelta(days=2)
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=past_start,
        ends_at=past_start + timedelta(hours=1),
        practice_units=1,
    )

    client = authenticated_client(student)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["nextLesson"] is None
    assert response.data["nextLessonAwaitingSchoolConfirmation"] is False
