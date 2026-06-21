from datetime import datetime, timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ..models import DrivingLesson, InstructorAvailabilitySlot, InstructorBookableLessonSlot, SchoolStaffMembership
from ..permissions import has_school_permission
from .lesson_slots import (
    _availability_ranges_for_date,
    _intersect_ranges,
    _lesson_ranges_for_date,
    _range_is_inside_available_ranges,
    _range_overlaps,
    _time_to_minutes,
    _minutes_to_time,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES

SLOT_DURATION_CHOICES = (60, 90, 120)


def _get_bookable_slot_instructor(*, school, membership, instructor_uuid=None):
    if instructor_uuid:
        instructor = (
            SchoolStaffMembership.objects.select_related("user")
            .filter(school=school, user__uuid=instructor_uuid, is_active=True)
            .first()
        )
        if instructor is None:
            raise ValidationError({"instructorUuid": "Nie znaleziono instruktora w tej szkole."})
        if not instructor.permissions.get("canTeachLessons"):
            raise ValidationError({"instructorUuid": "Wybrany pracownik nie prowadzi jazd."})
        if instructor.id != membership.id and not has_school_permission(
            membership,
            "canManageAvailability",
        ):
            raise PermissionDenied("Możesz zarządzać tylko własnymi slotami rezerwacji.")
        return instructor

    if membership.permissions.get("canTeachLessons"):
        return membership

    raise ValidationError({"instructorUuid": "Wybierz instruktora, dla którego chcesz dodać sloty."})


def _get_available_ranges_for_slot_window(school, instructor, date_value):
    school_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=None)
    )
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    return _intersect_ranges(
        _availability_ranges_for_date(school_slots, date_value),
        _availability_ranges_for_date(instructor_slots, date_value),
    )


def _get_instructor_lesson_ranges_for_date(school, instructor, date_value):
    start_bound = timezone.make_aware(datetime.combine(date_value, datetime.min.time()))
    end_bound = timezone.make_aware(datetime.combine(date_value, datetime.max.time()))
    lessons = DrivingLesson.objects.filter(
        school=school,
        instructor=instructor,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__lt=end_bound,
        ends_at__gt=start_bound,
    )
    return _lesson_ranges_for_date(lessons, date_value)


def _get_active_bookable_slot_ranges_for_date(school, instructor, date_value):
    return [
        (_time_to_minutes(slot.starts_at), _time_to_minutes(slot.ends_at))
        for slot in InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=instructor,
            date=date_value,
            is_active=True,
        )
    ]


def _validate_slot_window(*, date_value, starts_at, ends_at, duration_minutes):
    if duration_minutes not in SLOT_DURATION_CHOICES:
        raise ValidationError(
            {"durationMinutes": "Wybierz długość slotu: 60, 90 albo 120 minut."}
        )

    start_minutes = _time_to_minutes(starts_at)
    end_minutes = _time_to_minutes(ends_at)
    if end_minutes <= start_minutes:
        raise ValidationError({"endTime": "Godzina zakończenia musi być późniejsza niż początek."})

    total_minutes = end_minutes - start_minutes
    if total_minutes < duration_minutes:
        raise ValidationError(
            {"endTime": "Zakres musi pomieścić co najmniej jeden slot wybranej długości."}
        )
    if total_minutes % duration_minutes != 0:
        raise ValidationError(
            {
                "endTime": (
                    "Zakres musi dzielić się równo na sloty. "
                    "Zmień godzinę zakończenia albo długość slotu, aby nie zostawiać pustej przerwy."
                )
            }
        )

    now = timezone.now()
    first_start = timezone.make_aware(datetime.combine(date_value, starts_at))
    if first_start <= now:
        raise ValidationError({"date": "Sloty można dodać tylko dla przyszłych terminów."})

    return start_minutes, end_minutes


@transaction.atomic
def create_bookable_lesson_slots(*, school, membership, data):
    instructor = _get_bookable_slot_instructor(
        school=school,
        membership=membership,
        instructor_uuid=data.get("instructorUuid"),
    )
    date_value = data["date"]
    duration_minutes = data["durationMinutes"]
    start_minutes, end_minutes = _validate_slot_window(
        date_value=date_value,
        starts_at=data["startTime"],
        ends_at=data["endTime"],
        duration_minutes=duration_minutes,
    )
    available_ranges = _get_available_ranges_for_slot_window(
        school,
        instructor,
        date_value,
    )
    if not _range_is_inside_available_ranges(start_minutes, end_minutes, available_ranges):
        raise ValidationError(
            {
                "startTime": (
                    "Wybrany zakres musi mieścić się w dostępności szkoły i instruktora. "
                    "Sprawdź grafik albo dodaj dodatkową dostępność."
                )
            }
        )

    blocked_ranges = _get_instructor_lesson_ranges_for_date(school, instructor, date_value)
    existing_slot_ranges = _get_active_bookable_slot_ranges_for_date(
        school,
        instructor,
        date_value,
    )
    if _range_overlaps(start_minutes, end_minutes, blocked_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z zaplanowaną jazdą instruktora."}
        )
    if _range_overlaps(start_minutes, end_minutes, existing_slot_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z już wystawionym slotem rezerwacyjnym."}
        )

    slots = []
    current = start_minutes
    while current + duration_minutes <= end_minutes:
        slots.append(
            InstructorBookableLessonSlot(
                school=school,
                instructor=instructor,
                date=date_value,
                starts_at=_minutes_to_time(current),
                ends_at=_minutes_to_time(current + duration_minutes),
                note=data.get("note", ""),
            )
        )
        current += duration_minutes

    created_slots = InstructorBookableLessonSlot.objects.bulk_create(slots)
    return instructor, created_slots


@transaction.atomic
def hide_bookable_lesson_slot(*, school, membership, slot_uuid):
    slot = (
        InstructorBookableLessonSlot.objects.select_for_update(of=("self",))
        .select_related("instructor", "instructor__user")
        .filter(school=school, uuid=slot_uuid)
        .first()
    )
    if slot is None:
        raise ValidationError("Nie znaleziono slotu rezerwacyjnego.")
    if slot.instructor_id != membership.id and not has_school_permission(
        membership,
        "canManageAvailability",
    ):
        raise PermissionDenied("Możesz ukrywać tylko własne sloty rezerwacyjne.")
    if not slot.is_active:
        return slot

    slot.is_active = False
    slot.save(update_fields=["is_active", "updated_at"])
    return slot
