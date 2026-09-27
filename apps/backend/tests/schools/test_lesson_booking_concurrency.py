"""Booking locks each contended resource (instructor, car, the learner's slot) across the
conflict check and the insert, so the second of two requests sees the first; one test per
resource, since each is a separate row. PostgreSQL only.
"""

import threading
from datetime import date, timedelta

import pytest
from django.db import connection, connections
from rest_framework.exceptions import ValidationError

from apps.common.db_scope import global_scope
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_mutations import create_school_driving_lesson
from apps.schools.services.student_lesson_booking import reserve_student_course_lesson
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = [
    # serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
    # after a transactional test also empties what the data migrations wrote.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row-lock serialization requires PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


def _seed_license_category_b():
    # A transactional test run earlier flushes the category licensing/0001 seeds, so category B
    # is reseeded (licensing.LicenseCategory, not theory's).
    LicenseCategory.objects.get_or_create(
        code="B",
        defaults={
            "name": "Kategoria B",
            "description": "Prawo jazdy kategorii B",
            "min_age_years": 18,
        },
    )


def test_concurrent_lesson_creation_for_same_instructor_slot_yields_one_conflict():
    _seed_license_category_b()
    school = create_school("OSK Wyścig")
    create_weekly_availability(school)
    category = get_category("B")
    manager = create_membership(
        create_user("race-manager@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
    )
    instructor = create_membership(
        create_user("race-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    enrollment_1 = create_enrollment(
        user=create_user("race-student-1@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    enrollment_2 = create_enrollment(
        user=create_user("race-student-2@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    # Distinct vehicles so the only contended resource is the instructor slot.
    vehicle_1 = create_vehicle(school, category)
    vehicle_2 = create_vehicle(
        school,
        category,
        brand="Hyundai",
        model="i20",
        year=2024,
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    ends_at = starts_at + timedelta(minutes=90)

    def _payload(enrollment, vehicle):
        return {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at,
            "endsAt": ends_at,
        }

    barrier = threading.Barrier(2)
    results: list[tuple[bool, str]] = []
    results_lock = threading.Lock()

    def _attempt(enrollment, vehicle):
        try:
            barrier.wait(timeout=5)
            # These threads stand in for requests, so they declare the scope a request declares:
            # the ContextVar behind it is per thread.
            with global_scope():
                create_school_driving_lesson(membership=manager, data=_payload(enrollment, vehicle))
            with results_lock:
                results.append((True, ""))
        except ValidationError as exc:
            with results_lock:
                results.append((False, str(exc.detail)))
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_attempt, args=(enrollment_1, vehicle_1)),
        threading.Thread(target=_attempt, args=(enrollment_2, vehicle_2)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert len(results) == 2
    succeeded = [ok for ok, _ in results if ok]
    failed = [msg for ok, msg in results if not ok]

    # The invariant: an instructor is never double-booked for a slot, no matter
    # how the two concurrent requests interleave.
    booked = DrivingLesson.objects.filter(
        instructor=instructor,
        starts_at=starts_at,
        status__in=[DrivingLessonStatus.SCHEDULED, DrivingLessonStatus.PROPOSED],
    ).count()
    assert booked == 1

    # Exactly one request wins; the other gets a readable instructor conflict.
    assert len(succeeded) == 1
    assert len(failed) == 1
    assert "Instruktor" in failed[0]


def test_concurrent_lesson_creation_for_same_vehicle_yields_one_conflict():
    """The contended resource is the car: two instructors lock different rows,
    so only the vehicle lock keeps one car off two lessons.
    """
    _seed_license_category_b()
    school = create_school("OSK Wyścig Pojazd")
    create_weekly_availability(school)
    category = get_category("B")
    manager = create_membership(
        create_user("vehicle-race-manager@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
    )
    instructor_1 = create_membership(
        create_user("vehicle-race-instructor-1@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    instructor_2 = create_membership(
        create_user("vehicle-race-instructor-2@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor_1)
    create_weekly_availability(school, instructor_2)
    enrollment_1 = create_enrollment(
        user=create_user("vehicle-race-student-1@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    enrollment_2 = create_enrollment(
        user=create_user("vehicle-race-student-2@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    # One car in the fleet, so the vehicle is the only resource both requests want.
    vehicle = create_vehicle(school, category)
    starts_at = get_next_available_lesson_start(days_ahead=2)
    ends_at = starts_at + timedelta(minutes=90)

    def _payload(enrollment, instructor):
        return {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at,
            "endsAt": ends_at,
        }

    barrier = threading.Barrier(2)
    results: list[tuple[bool, str]] = []
    results_lock = threading.Lock()

    def _attempt(enrollment, instructor):
        try:
            barrier.wait(timeout=5)
            with global_scope():
                create_school_driving_lesson(
                    membership=manager,
                    data=_payload(enrollment, instructor),
                )
            with results_lock:
                results.append((True, ""))
        except ValidationError as exc:
            with results_lock:
                results.append((False, str(exc.detail)))
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_attempt, args=(enrollment_1, instructor_1)),
        threading.Thread(target=_attempt, args=(enrollment_2, instructor_2)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert len(results) == 2
    succeeded = [ok for ok, _ in results if ok]
    failed = [msg for ok, msg in results if not ok]

    # The invariant: one car drives one lesson at a time.
    booked = DrivingLesson.objects.filter(
        vehicle=vehicle,
        starts_at=starts_at,
        status__in=[DrivingLessonStatus.SCHEDULED, DrivingLessonStatus.PROPOSED],
    ).count()
    assert booked == 1

    assert len(succeeded) == 1
    assert len(failed) == 1
    # The field, not the sentence: the detailed variant of this message opens
    # with the brand and plate rather than a fixed word.
    assert "vehicleUuid" in failed[0]


def test_concurrent_student_bookings_of_one_slot_yield_one_conflict():
    """Two learners reserve the same published slot: the winner deactivates it,
    so the loser finds it gone.
    """
    _seed_license_category_b()
    school = create_school("OSK Wyścig Slot")
    create_weekly_availability(school)
    category = get_category("B")
    instructor = create_membership(
        create_user("slot-race-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    create_vehicle(school, category)
    starts_at = get_next_available_lesson_start(days_ahead=2)
    slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=starts_at.date(),
        start=starts_at.time().replace(second=0, microsecond=0),
        end=(starts_at + timedelta(minutes=90)).time().replace(second=0, microsecond=0),
    )

    def _learner(slug):
        return create_enrollment(
            user=create_user(f"slot-race-student-{slug}@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            assigned_instructor=instructor,
            started_at=date(2026, 1, 10),
            practice_done=4,
            practice_required=30,
        )

    enrollment_1 = _learner("1")
    enrollment_2 = _learner("2")

    barrier = threading.Barrier(2)
    results: list[tuple[bool, str]] = []
    results_lock = threading.Lock()

    def _attempt(enrollment):
        try:
            barrier.wait(timeout=5)
            with global_scope():
                reserve_student_course_lesson(
                    student_user=enrollment.user,
                    course_uuid=enrollment.uuid,
                    data={"bookableSlotUuid": str(slot.uuid)},
                )
            with results_lock:
                results.append((True, ""))
        except ValidationError as exc:
            with results_lock:
                results.append((False, str(exc.detail)))
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_attempt, args=(enrollment_1,)),
        threading.Thread(target=_attempt, args=(enrollment_2,)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert len(results) == 2
    succeeded = [ok for ok, _ in results if ok]
    failed = [msg for ok, msg in results if not ok]

    # The invariant: a published slot is spent once, and spending it closes it.
    assert DrivingLesson.objects.filter(booked_slot=slot).count() == 1
    slot.refresh_from_db()
    assert slot.is_active is False

    assert len(succeeded) == 1
    assert len(failed) == 1
    assert "bookableSlotUuid" in failed[0]
