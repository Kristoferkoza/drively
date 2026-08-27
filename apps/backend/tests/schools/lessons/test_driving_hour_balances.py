from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingHourBalance,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceType,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_selling_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
    get_past_lesson_start,
)
from tests.payments.helpers import school_service_checkout_payload

pytestmark = pytest.mark.django_db


def create_standalone_balance_fixture(quantity=4):
    manager = create_user("balance-manager@example.com")
    student = create_user(
        "balance-student@example.com",
        first_name="Ola",
        last_name="Doszkalająca",
    )
    instructor_user = create_user(
        "balance-instructor@example.com",
        first_name="Jan",
        last_name="Instruktor",
    )
    school = create_selling_school("OSK Salda Godzin")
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
    service = SchoolService.objects.create(
        school=school,
        name="Pakiet jazd doszkalających B",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        standalone_price=200,
        unit_label="godz.",
        min_quantity=1,
        max_quantity=20,
        available_standalone=True,
    )
    service.categories.add(category)

    checkout_response = authenticated_client(student).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=quantity),
        format="json",
    )
    assert checkout_response.status_code == 201
    balance = DrivingHourBalance.objects.get(user=student, service=service)
    return manager, student, instructor, school, vehicle, category, balance


def test_school_can_schedule_lesson_from_driving_hour_balance():
    manager, student, instructor, school, vehicle, _category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "drivingHourBalanceUuid": str(balance.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["sourceType"] == "driving_hour_balance"
    assert response.data["courseEnrollmentUuid"] is None
    assert response.data["drivingHourBalanceUuid"] == str(balance.uuid)
    assert response.data["studentName"] == "Ola Doszkalająca"
    lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert lesson.enrollment is None
    assert lesson.driving_hour_balance == balance
    balance.refresh_from_db()
    assert balance.used_units == 0
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()


def test_standalone_lesson_completion_consumes_driving_hour_balance():
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=3)
    )
    starts_at = get_past_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/"
    )

    assert response.status_code == 200
    assert response.data["status"] == "completed"
    balance.refresh_from_db()
    assert balance.used_units == 2
    assert balance.available_units == 1


def test_school_lesson_schedule_rejects_overbooking_driving_hour_balance():
    manager, _student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    first_start = get_next_available_lesson_start(days_ahead=2)
    DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=first_start,
        ends_at=first_start + timedelta(minutes=90),
        practice_units=1,
    )
    second_start = get_next_available_lesson_start(days_ahead=3)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "drivingHourBalanceUuid": str(balance.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": second_start.isoformat(),
            "endsAt": (second_start + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["practiceUnits"] == (
        "Saldo godzin jazdy nie wystarcza na zaplanowanie lekcji. Dostępne do zaplanowania: 1."
    )


def test_my_upcoming_lessons_include_standalone_balance_lessons():
    _manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=1,
    )
    client = authenticated_client(student)

    response = client.get("/api/v1/schools/my-lessons/upcoming/")

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data] == [str(lesson.uuid)]
    assert response.data[0]["sourceType"] == "driving_hour_balance"


def _open_enrollment(student, school, *, practice_done="0.00", practice_required="30.00"):
    return CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        practice_done=Decimal(practice_done),
        practice_required=Decimal(practice_required),
    )


def test_completing_a_standalone_lesson_credits_the_open_matching_enrollment():
    """QA-DATA-007: a package lesson counts toward this student's practical
    training hours when an enrollment in the same category and school is open
    at lesson time, and the surplus above the plan is not capped away."""
    manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    enrollment = _open_enrollment(student, school, practice_done="30.00", practice_required="30.00")
    starts_at = get_past_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )

    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")

    enrollment.refresh_from_db()
    # 30h already booked against the course plan plus 2h from the package,
    # above the plan and still visible.
    assert enrollment.practice_done == Decimal("32.00")


def test_completing_a_standalone_lesson_without_a_category_credits_no_enrollment():
    manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    balance.category = None
    balance.save(update_fields=["category"])
    enrollment = _open_enrollment(student, school)
    starts_at = get_past_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )

    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")

    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("0.00")


def test_completing_a_standalone_lesson_does_not_credit_a_closed_enrollment():
    manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    enrollment = _open_enrollment(student, school, practice_done="30.00")
    enrollment.status = CourseEnrollmentStatus.INACTIVE
    enrollment.closed_at = timezone.now()
    enrollment.closure_reason = CourseClosureReason.COMPLETED
    enrollment.save(update_fields=["status", "closed_at", "closure_reason"])
    starts_at = get_past_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )

    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")

    enrollment.refresh_from_db()
    assert enrollment.practice_done == Decimal("30.00")


def test_completing_a_standalone_lesson_credits_the_most_recently_started_open_enrollment():
    """D1 tie-break: two open enrollments in the same category is a
    theoretical edge case, not the expected path, but the deterministic
    choice (most recently started) must not silently pick the other one."""
    manager, student, instructor, school, vehicle, category, balance = (
        create_standalone_balance_fixture(quantity=2)
    )
    older = _open_enrollment(student, school)
    older.started_at = date(2026, 1, 1)
    older.save(update_fields=["started_at"])
    newer = _open_enrollment(student, school)
    newer.started_at = date(2026, 2, 1)
    newer.save(update_fields=["started_at"])
    starts_at = get_past_lesson_start()
    lesson = DrivingLesson.objects.create(
        driving_hour_balance=balance,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=Decimal("2.00"),
    )

    lesson.complete(completed_by=manager, completion_note="Jazda z pakietu.")

    older.refresh_from_db()
    newer.refresh_from_db()
    assert older.practice_done == Decimal("0.00")
    assert newer.practice_done == Decimal("2.00")
