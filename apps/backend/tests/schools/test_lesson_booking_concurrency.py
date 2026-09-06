"""Concurrency regression for staff lesson creation (L26-SEC-05).

Two staff requests book the same instructor for the same time slot at the same
moment. Without a row lock held across the conflict check and the insert, both
requests read the same "slot is free" snapshot and both succeed, double-booking
the instructor. With ``select_for_update`` on the instructor membership the two
requests serialize: one wins, the other observes the freshly created lesson and
is rejected with a readable conflict.

Requires PostgreSQL: SQLite (the fast test lane) has no row locking, so
``select_for_update`` is a silent no-op there and the race cannot be reproduced.
"""

import threading
from datetime import date, timedelta

import pytest
from django.db import connection, connections
from rest_framework.exceptions import ValidationError

from apps.common.db_scope import global_scope
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.lesson_mutations import create_school_driving_lesson
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = [
    # serialized_rollback: the flush after a transactional test also empties what the
    # data migrations wrote, and tests/conftest.py loads it back afterwards for
    # whichever test the worker runs next. This flag keeps that restore consistent
    # by stopping the flush from re-creating content types and permissions first.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row-lock serialization requires PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


def test_concurrent_lesson_creation_for_same_instructor_slot_yields_one_conflict():
    # transaction=True flushes the DB between tests, so when the payments refund
    # concurrency test (also transaction=True) runs first, the licensing category
    # that migration licensing/0001 seeds is gone by the time this test reads it
    # through get_category. Reseed the one category this test needs. (Note this is
    # licensing.LicenseCategory, distinct from the unrelated theory.LicenseCategory
    # that ensure_license_categories() populates.)
    LicenseCategory.objects.get_or_create(
        code="B",
        defaults={
            "name": "Kategoria B",
            "description": "Prawo jazdy kategorii B",
            "min_age_years": 18,
        },
    )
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
    enrollment_1 = CourseEnrollment.objects.create(
        user=create_user("race-student-1@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    enrollment_2 = CourseEnrollment.objects.create(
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
            # These threads stand in for two requests, so they declare what a
            # request declares. The conftest fixture cannot do it for them: it
            # opens the scope on the main thread and the ContextVar behind it is
            # per-thread by design (L26-SEC-09).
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
