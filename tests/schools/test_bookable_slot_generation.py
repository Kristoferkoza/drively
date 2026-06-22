from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.bookable_slot_generation import (
    generate_instructor_bookable_slot_preview,
)
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _next_date_for_weekday(weekday):
    target_date = timezone.localdate() + timedelta(days=14)
    while target_date.weekday() != weekday:
        target_date += timedelta(days=1)
    return target_date


def _aware(day, value):
    return timezone.make_aware(datetime.combine(day, value))


def _create_instructor_with_availability(
    *,
    weekday=0,
    school_start=time(8, 0),
    school_end=time(18, 0),
    instructor_start=time(8, 0),
    instructor_end=time(18, 0),
):
    school = create_school("OSK Generator Slotów")
    instructor_user = create_user(
        "slot-generator-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        weekday=weekday,
        starts_at=school_start,
        ends_at=school_end,
        is_available=True,
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        weekday=weekday,
        starts_at=instructor_start,
        ends_at=instructor_end,
        is_available=True,
    )
    return school, instructor


def test_bookable_slot_generation_prefers_configured_duration_without_dead_time():
    target_date = _next_date_for_weekday(0)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        week_start=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["dateFrom"] == target_date.isoformat()
    assert preview["preferredDurationMinutes"] == 90
    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "09:30", "durationMinutes": 90},
        {"startTime": "09:30", "endTime": "11:00", "durationMinutes": 90},
        {"startTime": "11:00", "endTime": "12:00", "durationMinutes": 60},
    ]


def test_bookable_slot_generation_uses_two_hour_slot_when_preferred_duration_leaves_gap():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(10, 0),
        instructor_start=time(8, 0),
        instructor_end=time(10, 0),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        week_start=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
    ]


def test_bookable_slot_generation_respects_availability_lessons_and_existing_slots():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(16, 0),
        instructor_start=time(8, 0),
        instructor_end=time(16, 0),
    )
    student = create_user("slot-generator-student@example.com")
    category = get_category("B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=_aware(target_date, time(10, 0)),
        ends_at=_aware(target_date, time(11, 30)),
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=target_date,
        starts_at=time(12, 0),
        ends_at=time(13, 0),
        is_available=False,
        note="Przerwa",
    )
    create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(13, 0),
        end=time(14, 30),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        week_start=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
        {"startTime": "14:30", "endTime": "16:00", "durationMinutes": 90},
    ]


def test_bookable_slot_generation_replace_mode_marks_only_free_existing_slots_to_hide():
    target_date = _next_date_for_weekday(3)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    free_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(8, 0),
        end=time(9, 30),
    )
    occupied_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(10, 0),
        end=time(11, 30),
    )
    student = create_user("slot-generator-occupied-student@example.com")
    category = get_category("B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=_aware(target_date, time(10, 0)),
        ends_at=_aware(target_date, time(11, 30)),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        week_start=target_date,
        preferred_duration_minutes=90,
        replace_existing_free_slots=True,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["replaceExistingFreeSlots"] is True
    assert preview["existingSlotUuidsToHide"] == [str(free_slot.uuid)]
    assert str(occupied_slot.uuid) not in preview["existingSlotUuidsToHide"]
    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "09:30", "durationMinutes": 90},
    ]


def test_bookable_slot_generation_rejects_unsupported_preferred_duration():
    target_date = _next_date_for_weekday(4)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )

    with pytest.raises(ValidationError) as exc_info:
        generate_instructor_bookable_slot_preview(
            school=school,
            instructor=instructor,
            week_start=target_date,
            preferred_duration_minutes=45,
        )

    assert "preferredDurationMinutes" in exc_info.value.detail
