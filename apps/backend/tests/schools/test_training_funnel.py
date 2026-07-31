"""L26-AN-07 - inquiry, enrolment, first lesson, state exam, and churn.

Both open questions from the spec are answered by the code under test: the
stages come from statuses the product already keeps, and churn is the closure
reason `L26-KUR-03` already records. These cases pin the answers.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    StudentLead,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

URL = "/api/v1/schools/memberships/{uuid}/analytics/training-funnel/"


def _panel_client(school):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(f"szkolenie-{school.pk}@example.com"),
        school=school,
        position="office",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=membership.user)
    return client


def _enroll(school, email, **overrides):
    return CourseEnrollment.objects.create(
        user=create_user(email),
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        **overrides,
    )


def _complete_a_lesson(enrollment):
    starts_at = timezone.now() - timedelta(days=3)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        category=LicenseCategory.objects.get(code="B"),
        status=DrivingLessonStatus.COMPLETED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )


def _sit_the_state_exam(enrollment, status=CourseExamStatus.PASSED):
    return CourseExam.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=status,
    )


def _steps(response):
    return {step["step"]: step["people"] for step in response.data["steps"]}


class TestStages:
    def test_the_cohort_thins_out_step_by_step(self):
        school = create_school("OSK Szkolenie Lejek")
        client = _panel_client(school)
        first = _enroll(school, "kursant-a@example.com")
        second = _enroll(school, "kursant-b@example.com")
        _enroll(school, "kursant-c@example.com")
        _complete_a_lesson(first)
        _complete_a_lesson(second)
        _sit_the_state_exam(first)

        response = client.get(URL.format(uuid=school.uuid))

        assert response.status_code == 200
        assert _steps(response) == {
            "INQUIRY": 0,
            "ENROLLED": 3,
            "FIRST_LESSON": 2,
            "STATE_EXAM": 1,
        }

    def test_a_scheduled_exam_is_not_an_exam_somebody_sat(self):
        # A date in the diary is a plan; the stage is about having taken it.
        school = create_school("OSK Szkolenie Zaplanowany")
        client = _panel_client(school)
        enrollment = _enroll(school, "kursant-plan@example.com")
        _sit_the_state_exam(enrollment, status=CourseExamStatus.SCHEDULED)

        response = client.get(URL.format(uuid=school.uuid))

        assert _steps(response)["STATE_EXAM"] == 0

    def test_a_failed_exam_still_counts_as_taken(self):
        # The stage asks how far the course got, not how it ended.
        school = create_school("OSK Szkolenie Oblany")
        client = _panel_client(school)
        enrollment = _enroll(school, "kursant-oblal@example.com")
        _sit_the_state_exam(enrollment, status=CourseExamStatus.FAILED)

        response = client.get(URL.format(uuid=school.uuid))

        assert _steps(response)["STATE_EXAM"] == 1

    def test_an_internal_exam_is_not_the_state_one(self):
        school = create_school("OSK Szkolenie Wewnetrzny")
        client = _panel_client(school)
        enrollment = _enroll(school, "kursant-wew@example.com")
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.INTERNAL,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.PASSED,
        )

        response = client.get(URL.format(uuid=school.uuid))

        assert _steps(response)["STATE_EXAM"] == 0

    def test_a_cancelled_lesson_is_not_a_first_drive(self):
        school = create_school("OSK Szkolenie Odwolana")
        client = _panel_client(school)
        enrollment = _enroll(school, "kursant-odwolal@example.com")
        lesson = _complete_a_lesson(enrollment)
        lesson.status = DrivingLessonStatus.CANCELLED
        lesson.save(update_fields=["status"])

        response = client.get(URL.format(uuid=school.uuid))

        assert _steps(response)["FIRST_LESSON"] == 0

    def test_an_inquiry_is_counted_but_not_treated_as_the_cohort(self):
        # A lead has no account, so it cannot be followed into an enrolment.
        # Saying so is the difference between a count and a fake conversion.
        school = create_school("OSK Szkolenie Zapytanie")
        client = _panel_client(school)
        StudentLead.objects.create(
            school=school,
            category=LicenseCategory.objects.get(code="B"),
            name="Ola",
            phone="+48 601 202 303",
        )
        _enroll(school, "kursant-zapisany@example.com")

        response = client.get(URL.format(uuid=school.uuid))
        steps = {step["step"]: step for step in response.data["steps"]}

        assert steps["INQUIRY"]["people"] == 1
        assert steps["INQUIRY"]["isCohort"] is False
        assert steps["ENROLLED"]["conversionFromPrevious"] is None


class TestChurn:
    def test_an_interrupted_course_is_churn(self):
        school = create_school("OSK Szkolenie Churn")
        client = _panel_client(school)
        for index in range(4):
            _enroll(school, f"kursant-churn-{index}@example.com")
        dropped = CourseEnrollment.objects.filter(school=school).first()
        dropped.closure_reason = CourseClosureReason.INTERRUPTED
        dropped.status = CourseEnrollmentStatus.INACTIVE
        dropped.save(update_fields=["closure_reason", "status"])

        response = client.get(URL.format(uuid=school.uuid))

        assert response.data["churn"]["interrupted"] == 1
        assert response.data["churn"]["rate"] == 25

    def test_a_finished_course_is_not_churn(self):
        school = create_school("OSK Szkolenie Ukonczony")
        client = _panel_client(school)
        finished = _enroll(school, "kursant-ukonczyl@example.com")
        finished.closure_reason = CourseClosureReason.COMPLETED
        finished.status = CourseEnrollmentStatus.INACTIVE
        finished.save(update_fields=["closure_reason", "status"])

        response = client.get(URL.format(uuid=school.uuid))

        assert response.data["churn"]["interrupted"] == 0

    def test_dropping_out_before_the_first_lesson_is_told_apart(self):
        # Somebody who paid and never got behind the wheel is a different
        # problem from somebody who stopped halfway.
        school = create_school("OSK Szkolenie Bez Jazdy")
        client = _panel_client(school)
        never_drove = _enroll(school, "kursant-nie-jechal@example.com")
        stopped_later = _enroll(school, "kursant-przerwal@example.com")
        _complete_a_lesson(stopped_later)
        for enrollment in (never_drove, stopped_later):
            enrollment.closure_reason = CourseClosureReason.INTERRUPTED
            enrollment.status = CourseEnrollmentStatus.INACTIVE
            enrollment.save(update_fields=["closure_reason", "status"])

        response = client.get(URL.format(uuid=school.uuid))

        assert response.data["churn"]["interrupted"] == 2
        assert response.data["churn"]["interruptedBeforeFirstLesson"] == 1

    def test_no_students_means_no_rate_rather_than_zero(self):
        school = create_school("OSK Szkolenie Pusty")
        client = _panel_client(school)

        response = client.get(URL.format(uuid=school.uuid))

        assert response.data["churn"]["rate"] is None
        assert response.data["isMeasured"] is False


class TestScope:
    def test_another_school_students_are_never_counted(self):
        school = create_school("OSK Szkolenie Nasze")
        other = create_school("OSK Szkolenie Cudze")
        client = _panel_client(school)
        _enroll(other, "kursant-obcy@example.com")

        response = client.get(URL.format(uuid=school.uuid))

        assert _steps(response)["ENROLLED"] == 0
