from datetime import datetime

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import (
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)
from ..slot_rules import SLOT_DURATION_CHOICES
from .availability_slot_fields import availability_ranges_for_date
from .lesson_slots import (
    _get_scheduled_instructor_lessons,
    _lesson_ranges_for_date,
)
from .student_bookable_slots import _get_active_bookable_lesson_slots
from .time_ranges import (
    range_overlaps,
    time_to_minutes,
)


def _get_available_ranges_for_slot_window(school, instructor, date_value):
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    return availability_ranges_for_date(instructor_slots, date_value)


def _get_instructor_lesson_ranges_for_date(school, instructor, date_value):
    lessons = _get_scheduled_instructor_lessons(school, instructor, date_value, date_value)
    return _lesson_ranges_for_date(lessons, date_value)


def _get_active_bookable_slot_ranges_for_date(school, instructor, date_value, *, excluding=None):
    return [
        (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        for slot in _get_active_bookable_lesson_slots(school, instructor, date_value, date_value)
        if slot != excluding
    ]


def _slot_window_minutes(*, starts_at, ends_at, duration_minutes):
    if duration_minutes not in SLOT_DURATION_CHOICES:
        raise ValidationError(
            {"durationMinutes": "Wybierz długość jazdy: 60, 90 albo 120 minut."},
            code="invalid_slot_duration",
        )

    start_minutes = time_to_minutes(starts_at)
    end_minutes = time_to_minutes(ends_at)
    if end_minutes <= start_minutes:
        raise ValidationError(
            {"endTime": "Godzina zakończenia musi być późniejsza niż początek."},
            code="end_before_start",
        )
    return start_minutes, end_minutes


def _reject_slot_in_past(date_value, starts_at):
    if timezone.make_aware(datetime.combine(date_value, starts_at)) <= timezone.now():
        raise ValidationError(
            {"date": "Wolny termin można wystawić tylko na dzisiaj albo później."},
            code="slot_date_in_past",
        )


def _validate_slot_window(*, date_value, starts_at, ends_at, duration_minutes):
    start_minutes, end_minutes = _slot_window_minutes(
        starts_at=starts_at, ends_at=ends_at, duration_minutes=duration_minutes
    )
    total_minutes = end_minutes - start_minutes
    if total_minutes < duration_minutes:
        raise ValidationError(
            {"endTime": "Zakres musi pomieścić co najmniej jedną jazdę wybranej długości."},
            code="range_shorter_than_slot",
        )
    if total_minutes % duration_minutes != 0:
        raise ValidationError(
            {
                "endTime": (
                    "Zakres musi dzielić się równo na jazdy wybranej długości. "
                    "Zmień godzinę zakończenia albo długość jazdy, "
                    "aby nie zostawiać pustej przerwy."
                )
            },
            code="range_not_divisible_by_slot",
        )
    _reject_slot_in_past(date_value, starts_at)
    return start_minutes, end_minutes


def _validate_single_slot_window(*, date_value, starts_at, ends_at, duration_minutes):
    start_minutes, end_minutes = _slot_window_minutes(
        starts_at=starts_at, ends_at=ends_at, duration_minutes=duration_minutes
    )
    if end_minutes - start_minutes != duration_minutes:
        raise ValidationError(
            {"durationMinutes": "Długość jazdy musi odpowiadać zakresowi godzin."},
            code="duration_mismatches_range",
        )
    _reject_slot_in_past(date_value, starts_at)
    return start_minutes, end_minutes


def _get_slot_date_range(slot_payloads):
    dates = [slot_payload["date"] for slot_payload in slot_payloads]
    if not dates:
        return None, None
    return min(dates), max(dates)


def _get_existing_slots_for_commit(
    school,
    instructor,
    date_from,
    date_to,
    slot_uuids_to_delete,
):
    date_range_query = Q(date__gte=date_from, date__lte=date_to)
    delete_query = Q(uuid__in=slot_uuids_to_delete)
    return list(
        InstructorBookableLessonSlot.objects.select_for_update(of=("self",))
        .filter(
            date_range_query | delete_query,
            school=school,
            instructor=instructor,
            is_active=True,
        )
        .order_by("date", "starts_at", "id")
    )


def _get_requested_slots_to_delete(*, existing_slots, slot_uuids_to_delete):
    requested_uuids = {str(slot_uuid) for slot_uuid in slot_uuids_to_delete}
    slots_by_uuid = {str(slot.uuid): slot for slot in existing_slots}
    missing_uuids = requested_uuids - set(slots_by_uuid)
    if missing_uuids:
        raise ValidationError(
            {
                "existingSlotUuidsToDelete": (
                    "Nie znaleziono jednego z wolnych terminów do usunięcia. "
                    "Odśwież podgląd generatora i spróbuj ponownie."
                )
            },
            code="slot_to_delete_not_found",
        )
    return [slots_by_uuid[slot_uuid] for slot_uuid in requested_uuids]


def _validate_slots_to_delete_are_free(slots_to_delete, lesson_ranges_by_date):
    for slot in slots_to_delete:
        starts_at = timezone.make_aware(datetime.combine(slot.date, slot.starts_at))
        if starts_at <= timezone.now():
            raise ValidationError(
                {"existingSlotUuidsToDelete": "Nie można usuwać wolnych terminów z przeszłości."},
                code="slot_in_past",
            )
        if range_overlaps(
            time_to_minutes(slot.starts_at),
            time_to_minutes(slot.ends_at),
            lesson_ranges_by_date.get(slot.date, []),
        ):
            raise ValidationError(
                {
                    "existingSlotUuidsToDelete": (
                        "Nie można usunąć terminu, który został już zajęty przez lekcję."
                    )
                },
                code="slot_already_booked",
            )


def _build_ranges_by_date(slots):
    ranges_by_date = {}
    for slot in slots:
        ranges_by_date.setdefault(slot.date, []).append(
            (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        )
    return ranges_by_date


def _validate_generated_slots_do_not_overlap(slot_payloads):
    ranges_by_date = {}
    for slot_payload in slot_payloads:
        start_minutes = time_to_minutes(slot_payload["startTime"])
        end_minutes = time_to_minutes(slot_payload["endTime"])
        date_ranges = ranges_by_date.setdefault(slot_payload["date"], [])
        if range_overlaps(start_minutes, end_minutes, date_ranges):
            raise ValidationError(
                {"slots": "Proponowane terminy nie mogą na siebie nachodzić."}, code="slots_overlap"
            )
        date_ranges.append((start_minutes, end_minutes))
