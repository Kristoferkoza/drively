from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.bookable_slot_generation import (
    generate_instructor_bookable_slot_preview,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def _bookable_slot_generation_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}" "/calendar/bookable-slots/generate-preview/"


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
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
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
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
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


def test_bookable_slot_generation_proposes_nothing_on_a_school_closure():
    target_date = _next_date_for_weekday(0)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=target_date,
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == []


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
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
    ]


def test_bookable_slot_generation_uses_instructor_availability_without_school_hours():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(10, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=120,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
        {"startTime": "10:00", "endTime": "12:00", "durationMinutes": 120},
    ]


def test_bookable_slot_generation_preview_accepts_custom_date_range():
    date_from = _next_date_for_weekday(0)
    date_to = date_from + timedelta(days=1)
    school, instructor = _create_instructor_with_availability(
        weekday=date_from.weekday(),
        school_start=time(8, 0),
        school_end=time(16, 0),
        instructor_start=time(8, 0),
        instructor_end=time(10, 0),
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        weekday=date_to.weekday(),
        starts_at=time(13, 0),
        ends_at=time(15, 0),
        is_available=True,
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=date_from,
        date_to=date_to,
        preferred_duration_minutes=120,
        now=_aware(date_from - timedelta(days=1), time(12, 0)),
    )

    assert preview["dateFrom"] == date_from.isoformat()
    assert preview["dateTo"] == date_to.isoformat()
    assert [day["date"] for day in preview["days"]] == [
        date_from.isoformat(),
        date_to.isoformat(),
    ]
    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
    ]
    assert preview["days"][1]["slots"] == [
        {"startTime": "13:00", "endTime": "15:00", "durationMinutes": 120},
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
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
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
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
        {"startTime": "14:30", "endTime": "16:00", "durationMinutes": 90},
    ]


def test_bookable_slot_generation_preview_includes_day_diagnostics():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(16, 0),
        instructor_start=time(8, 0),
        instructor_end=time(16, 0),
    )
    student = create_user("slot-generator-diagnostics-student@example.com")
    category = get_category("B")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        starts_at=_aware(target_date, time(10, 0)),
        ends_at=_aware(target_date, time(11, 0)),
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
        start=time(14, 0),
        end=time(15, 0),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=60,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    diagnostics = preview["days"][0]["diagnostics"]

    assert diagnostics["availabilityRanges"] == [
        {"startTime": "08:00", "endTime": "12:00", "durationMinutes": 240},
        {"startTime": "13:00", "endTime": "16:00", "durationMinutes": 180},
    ]
    assert diagnostics["remainingRanges"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
        {"startTime": "11:00", "endTime": "12:00", "durationMinutes": 60},
        {"startTime": "13:00", "endTime": "14:00", "durationMinutes": 60},
        {"startTime": "15:00", "endTime": "16:00", "durationMinutes": 60},
    ]
    assert diagnostics["replacementRanges"] == []
    assert diagnostics["warnings"] == []
    assert diagnostics["blockedRanges"] == [
        {
            "startTime": "10:00",
            "endTime": "11:00",
            "durationMinutes": 60,
            "source": "scheduled_lesson",
            "sourceLabel": "Lekcja",
            "label": "Lekcja: slot-generator-diagnostics-student@example.com",
            "description": "Praktyka ogólna · kategoria B",
        },
        {
            "startTime": "12:00",
            "endTime": "13:00",
            "durationMinutes": 60,
            "source": "instructor_unavailability",
            "sourceLabel": "Niedostępność",
            "label": "Niedostępność: Przerwa",
            "description": "Jednorazowa niedostępność instruktora.",
        },
        {
            "startTime": "14:00",
            "endTime": "15:00",
            "durationMinutes": 60,
            "source": "existing_bookable_slot",
            "sourceLabel": "Istniejący wolny termin",
            "label": "Istniejący wolny termin",
            "description": "Blokuje generator, bo zastępowanie wolnych terminów jest wyłączone.",
        },
    ]
    assert diagnostics["message"] == "Generator znalazł propozycje dla tego dnia."


def test_bookable_slot_generation_preview_returns_typed_warning_codes():
    target_date = _next_date_for_weekday(3)
    school = create_school("OSK Generator Ostrzeżeń")
    instructor_user = create_user(
        "slot-generator-warning-instructor@example.com",
        first_name="Ewa",
        last_name="Instruktorka",
    )
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=90,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    diagnostics = preview["days"][0]["diagnostics"]

    assert diagnostics["message"] == "Brak dostępności instruktora w tym dniu."
    assert diagnostics["warnings"] == [
        {
            "code": "no_availability",
            "message": "Brak dostępności instruktora w tym dniu.",
        },
    ]


def test_bookable_slot_generation_replace_mode_marks_only_free_existing_slots_to_delete():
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
        note="Poranny slot demo",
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
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        starts_at=_aware(target_date, time(10, 0)),
        ends_at=_aware(target_date, time(11, 30)),
    )

    preview = generate_instructor_bookable_slot_preview(
        school=school,
        instructor=instructor,
        viewer=instructor,
        date_from=target_date,
        date_to=target_date,
        preferred_duration_minutes=90,
        replace_existing_free_slots=True,
        now=_aware(target_date - timedelta(days=1), time(12, 0)),
    )

    assert preview["replaceExistingFreeSlots"] is True
    assert preview["existingSlotUuidsToDelete"] == [str(free_slot.uuid)]
    assert str(occupied_slot.uuid) not in preview["existingSlotUuidsToDelete"]
    assert preview["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
    ]
    assert preview["days"][0]["diagnostics"]["replacementRanges"] == [
        {
            "uuid": str(free_slot.uuid),
            "startTime": "08:00",
            "endTime": "09:30",
            "durationMinutes": 90,
            "label": "Wolny termin: Poranny slot demo",
            "description": (
                "Zostanie usunięty przy zapisie, bo jest aktywny, zaczyna się "
                "w przyszłości i nie koliduje z zaplanowaną lekcją."
            ),
        }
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
            viewer=instructor,
            date_from=target_date,
            date_to=target_date,
            preferred_duration_minutes=45,
        )

    assert "preferredDurationMinutes" in exc_info.value.detail


def test_bookable_slot_generation_preview_api_returns_preview_without_saving_slots():
    target_date = _next_date_for_weekday(0)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    manager = create_user("slot-generator-preview-manager@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        _bookable_slot_generation_url(school),
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "preferredDurationMinutes": 90,
            "replaceExistingFreeSlots": False,
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["dateFrom"] == target_date.isoformat()
    assert response.data["dateTo"] == target_date.isoformat()
    assert response.data["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "09:30", "durationMinutes": 90},
        {"startTime": "09:30", "endTime": "11:00", "durationMinutes": 90},
        {"startTime": "11:00", "endTime": "12:00", "durationMinutes": 60},
    ]
    assert InstructorBookableLessonSlot.objects.filter(school=school).count() == 0


def test_bookable_slot_generation_preview_api_defaults_to_current_instructor():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(9, 0),
        school_end=time(11, 0),
        instructor_start=time(9, 0),
        instructor_end=time(11, 0),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_url(school),
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "preferredDurationMinutes": 90,
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["days"][0]["slots"] == [
        {"startTime": "09:00", "endTime": "11:00", "durationMinutes": 120},
    ]


def test_bookable_slot_generation_preview_api_rejects_other_instructor():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    other_user = create_user("slot-generator-other-instructor@example.com")
    other_instructor = create_membership(
        other_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_url(school),
        {
            "instructorUuid": str(other_instructor.user.uuid),
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "preferredDurationMinutes": 90,
        },
        format="json",
    )

    assert response.status_code == 403


def _bookable_slot_generation_commit_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}" "/calendar/bookable-slots/generate-commit/"


def test_bookable_slot_generation_commit_api_creates_slots_and_deletes_free_slots():
    target_date = _next_date_for_weekday(0)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    existing_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(8, 0),
        end=time(9, 30),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "existingSlotUuidsToDelete": [str(existing_slot.uuid)],
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "08:00",
                    "endTime": "09:30",
                    "durationMinutes": 90,
                },
                {
                    "date": target_date.isoformat(),
                    "startTime": "09:30",
                    "endTime": "11:00",
                    "durationMinutes": 90,
                },
                {
                    "date": target_date.isoformat(),
                    "startTime": "11:00",
                    "endTime": "12:00",
                    "durationMinutes": 60,
                },
            ],
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["instructorUuid"] == str(instructor.user.uuid)
    assert response.data["createdCount"] == 3
    assert response.data["deletedCount"] == 1
    assert not InstructorBookableLessonSlot.objects.filter(pk=existing_slot.pk).exists()
    assert (
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            is_active=True,
        ).count()
        == 3
    )


def test_bookable_slot_generation_commit_api_refuses_to_delete_occupied_slot():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    occupied_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(10, 0),
        end=time(11, 30),
    )
    student = create_user("slot-generator-commit-student@example.com")
    category = get_category("B")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        starts_at=_aware(target_date, time(10, 0)),
        ends_at=_aware(target_date, time(11, 30)),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "existingSlotUuidsToDelete": [str(occupied_slot.uuid)],
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "08:00",
                    "endTime": "09:30",
                    "durationMinutes": 90,
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    occupied_slot.refresh_from_db()
    assert occupied_slot.is_active is True
    assert (
        InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            starts_at=time(8, 0),
            ends_at=time(9, 30),
        ).count()
        == 0
    )


def test_bookable_slot_generation_commit_api_validates_against_instructor_availability_only():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(10, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "08:00",
                    "endTime": "10:00",
                    "durationMinutes": 120,
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["createdCount"] == 1
    slot = InstructorBookableLessonSlot.objects.get(school=school)
    assert slot.starts_at == time(8, 0)
    assert slot.ends_at == time(10, 0)


def test_bookable_slot_generation_commit_api_rejects_overlapping_payload_slots():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "08:00",
                    "endTime": "09:30",
                    "durationMinutes": 90,
                },
                {
                    "date": target_date.isoformat(),
                    "startTime": "09:00",
                    "endTime": "10:30",
                    "durationMinutes": 90,
                },
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert InstructorBookableLessonSlot.objects.filter(school=school).count() == 0


def test_bookable_slot_generation_commit_api_rejects_existing_slot_overlap():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    existing_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(9, 30),
        end=time(11, 0),
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "10:00",
                    "endTime": "11:00",
                    "durationMinutes": 60,
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert "slot_conflicts_with_slot" in str(response.data["codes"])
    existing_slot.refresh_from_db()
    assert existing_slot.is_active is True
    assert InstructorBookableLessonSlot.objects.filter(school=school).count() == 1


def test_bookable_slot_generation_commit_api_rejects_other_instructor():
    target_date = _next_date_for_weekday(3)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    other_user = create_user("slot-generator-commit-other-instructor@example.com")
    other_instructor = create_membership(
        other_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "instructorUuid": str(other_instructor.user.uuid),
            "slots": [
                {
                    "date": target_date.isoformat(),
                    "startTime": "08:00",
                    "endTime": "09:30",
                    "durationMinutes": 90,
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 403


def _bookable_slot_instructor_preferences_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}" "/calendar/instructor-preferences/"


def _calendar_range_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/calendar/range/"


def test_calendar_range_exposes_instructor_preferred_lesson_duration():
    target_date = _next_date_for_weekday(0)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    instructor.preferred_lesson_duration_minutes = 120
    instructor.save(update_fields=["preferred_lesson_duration_minutes"])
    client = authenticated_client(instructor.user)

    response = client.get(
        _calendar_range_url(school),
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["instructors"] == [
        {
            "uuid": str(instructor.user.uuid),
            "name": "Adam Instruktor",
            "email": instructor.user.email,
            "categories": ["B"],
            "isCurrentUser": True,
            "canManageSlots": True,
            "preferredLessonDurationMinutes": 120,
        }
    ]


def test_bookable_slot_generation_preview_api_uses_instructor_preferred_duration_by_default():
    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
        school_start=time(8, 0),
        school_end=time(12, 0),
        instructor_start=time(8, 0),
        instructor_end=time(12, 0),
    )
    instructor.preferred_lesson_duration_minutes = 120
    instructor.save(update_fields=["preferred_lesson_duration_minutes"])
    client = authenticated_client(instructor.user)

    response = client.post(
        _bookable_slot_generation_url(school),
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["preferredDurationMinutes"] == 120
    assert response.data["days"][0]["slots"] == [
        {"startTime": "08:00", "endTime": "10:00", "durationMinutes": 120},
        {"startTime": "10:00", "endTime": "12:00", "durationMinutes": 120},
    ]


def test_instructor_can_update_own_bookable_slot_generation_preferences():
    target_date = _next_date_for_weekday(2)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    client = authenticated_client(instructor.user)

    response = client.patch(
        _bookable_slot_instructor_preferences_url(school),
        {"preferredLessonDurationMinutes": 60},
        format="json",
    )

    assert response.status_code == 200
    assert response.data == {
        "instructorUuid": str(instructor.user.uuid),
        "preferredLessonDurationMinutes": 60,
    }
    instructor.refresh_from_db()
    assert instructor.preferred_lesson_duration_minutes == 60


def test_manager_can_update_instructor_bookable_slot_generation_preferences():
    target_date = _next_date_for_weekday(3)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    manager = create_user("slot-generator-preferences-manager@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.patch(
        _bookable_slot_instructor_preferences_url(school),
        {
            "instructorUuid": str(instructor.user.uuid),
            "preferredLessonDurationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 200
    instructor.refresh_from_db()
    assert instructor.preferred_lesson_duration_minutes == 60


def test_instructor_cannot_update_other_instructor_generation_preferences():
    target_date = _next_date_for_weekday(4)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    other_user = create_user("slot-generator-preferences-other@example.com")
    other_instructor = create_membership(
        other_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor.user)

    response = client.patch(
        _bookable_slot_instructor_preferences_url(school),
        {
            "instructorUuid": str(other_instructor.user.uuid),
            "preferredLessonDurationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 403
    other_instructor.refresh_from_db()
    assert other_instructor.preferred_lesson_duration_minutes == 90


def test_generation_preferences_reject_unsupported_duration():
    target_date = _next_date_for_weekday(5)
    school, instructor = _create_instructor_with_availability(
        weekday=target_date.weekday(),
    )
    client = authenticated_client(instructor.user)

    response = client.patch(
        _bookable_slot_instructor_preferences_url(school),
        {"preferredLessonDurationMinutes": 45},
        format="json",
    )

    assert response.status_code == 400
    instructor.refresh_from_db()
    assert instructor.preferred_lesson_duration_minutes == 90


def test_instructor_preferences_reject_a_malformed_instructor_uuid():
    school, instructor = _create_instructor_with_availability()
    client = authenticated_client(instructor.user)

    response = client.get(
        _bookable_slot_instructor_preferences_url(school),
        {"instructorUuid": "not-a-uuid"},
    )

    assert response.status_code == 400
    assert "instructorUuid" in response.data


@pytest.mark.parametrize(
    ("keys", "allowed"),
    [({"canManageAvailability": True}, True), ({"canManageLessons": True}, False)],
    ids=["manage_availability", "manage_lessons_only"],
)
def test_generation_preview_and_commit_agree_for_another_instructor(keys, allowed):
    """Viewing a colleague's calendar is not changing their slots; the preview asks what the commit asks."""
    from apps.schools.models import SchoolStaffDataScope

    target_date = _next_date_for_weekday(1)
    school, instructor = _create_instructor_with_availability(weekday=target_date.weekday())
    colleague = create_user("slot-generator-colleague@example.com")
    create_membership(
        colleague,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, **keys},
        categories=["B"],
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    client = authenticated_client(colleague)
    day = target_date.isoformat()

    preview = client.post(
        _bookable_slot_generation_url(school),
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": day,
            "dateTo": day,
            "preferredDurationMinutes": 90,
        },
        format="json",
    )
    commit = client.post(
        _bookable_slot_generation_commit_url(school),
        {
            "instructorUuid": str(instructor.user.uuid),
            "slots": [
                {"date": day, "startTime": "08:00", "endTime": "09:30", "durationMinutes": 90}
            ],
        },
        format="json",
    )

    if allowed:
        assert preview.status_code == 200
        assert commit.status_code in (200, 201)
    else:
        assert preview.status_code == commit.status_code == 403
        assert "not_own_slots" in str(preview.data)
        assert "not_own_slots" in str(commit.data)
