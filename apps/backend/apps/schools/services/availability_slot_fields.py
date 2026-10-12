from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import InstructorAvailabilitySlot


def normalize_local_time(value):
    return timezone.localtime(value).time().replace(second=0, microsecond=0)


def _slot_date(slot):
    return slot.get("date") if isinstance(slot, dict) else slot.date


def _slot_weekday(slot):
    return slot.get("weekday") if isinstance(slot, dict) else slot.weekday


def _slot_starts_at(slot):
    return slot.get("starts_at") if isinstance(slot, dict) else slot.starts_at


def _slot_ends_at(slot):
    return slot.get("ends_at") if isinstance(slot, dict) else slot.ends_at


def _slot_is_available(slot):
    return slot.get("is_available") if isinstance(slot, dict) else slot.is_available


def _slot_uuid(slot):
    return slot.get("uuid") if isinstance(slot, dict) else slot.uuid


def _slot_scope(slot):
    date_value = _slot_date(slot)
    if date_value is not None:
        return "dateExceptions", date_value
    return "weeklyAvailability", _slot_weekday(slot)


def _slot_overlaps_range(slot, slot_date, start_time, end_time):
    return (
        _slot_date(slot) == slot_date
        and _slot_starts_at(slot) < end_time
        and _slot_ends_at(slot) > start_time
    )


def _slot_contains_range(slot, slot_date, start_time, end_time):
    return (
        _slot_date(slot) == slot_date
        and _slot_starts_at(slot) <= start_time
        and _slot_ends_at(slot) >= end_time
    )


def _weekly_slot_contains_range(slot, weekday, start_time, end_time):
    return (
        _slot_date(slot) is None
        and _slot_weekday(slot) == weekday
        and _slot_starts_at(slot) <= start_time
        and _slot_ends_at(slot) >= end_time
    )


def _build_weekly_slot_dicts(school, instructor, weekly_availability):
    slots = []
    for day_key, day_value in weekly_availability.items():
        if not day_value["enabled"]:
            continue
        weekday = (
            "MONDAY",
            "TUESDAY",
            "WEDNESDAY",
            "THURSDAY",
            "FRIDAY",
            "SATURDAY",
            "SUNDAY",
        ).index(day_key)
        slots.extend(
            {
                "school": school,
                "instructor": instructor,
                "weekday": weekday,
                "date": None,
                "starts_at": availability_range["from"],
                "ends_at": availability_range["to"],
                "is_available": True,
                "note": "",
            }
            for availability_range in day_value["ranges"]
        )
    return slots


def _build_exception_slot_dicts(school, instructor, date_exceptions):
    return [
        {
            "school": school,
            "instructor": instructor,
            "weekday": None,
            "date": item["date"],
            "starts_at": item["starts_at"],
            "ends_at": item["ends_at"],
            "is_available": item["is_available"],
            "note": item["note"],
        }
        for item in date_exceptions
    ]


def build_proposed_availability_slots(school, instructor, validated_data):
    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        )
    )

    weekly_slots = (
        _build_weekly_slot_dicts(
            school,
            instructor,
            validated_data["weeklyAvailability"],
        )
        if "weeklyAvailability" in validated_data
        else [slot for slot in existing_slots if slot.date is None]
    )
    exception_slots = (
        _build_exception_slot_dicts(
            school,
            instructor,
            validated_data["dateExceptions"],
        )
        if "dateExceptions" in validated_data
        else [slot for slot in existing_slots if slot.date is not None]
    )
    return [*weekly_slots, *exception_slots]


def format_date_exception_overlap_message(day):
    return f"Wyjątki dostępności nakładają się w dniu {day:%d.%m.%Y}. Usuń albo zmień jeden z nich."


def _format_availability_overlap_message(field, scope_value):
    if field == "weeklyAvailability":
        return "Zakresy tygodniowej dostępności nie mogą na siebie nachodzić."
    return format_date_exception_overlap_message(scope_value)


def validate_availability_slot_overlaps(slots):
    grouped_slots = {}
    for slot in slots:
        field, scope_value = _slot_scope(slot)
        grouped_slots.setdefault((field, scope_value), []).append(slot)

    for (field, scope_value), group in grouped_slots.items():
        ordered_slots = sorted(group, key=_slot_starts_at)
        previous_slot = None
        for slot in ordered_slots:
            if previous_slot is not None and _slot_starts_at(slot) < _slot_ends_at(previous_slot):
                raise ValidationError(
                    {field: [_format_availability_overlap_message(field, scope_value)]},
                    code="availability_overlap",
                )
            previous_slot = slot


def is_lesson_within_availability_slots(slots, starts_at, ends_at):
    local_start = timezone.localtime(starts_at)
    local_end = timezone.localtime(ends_at)
    if local_start.date() != local_end.date():
        return False

    lesson_date = local_start.date()
    start_time = normalize_local_time(starts_at)
    end_time = normalize_local_time(ends_at)

    if any(
        not _slot_is_available(slot)
        and _slot_overlaps_range(slot, lesson_date, start_time, end_time)
        for slot in slots
    ):
        return False

    if any(
        _slot_is_available(slot) and _slot_contains_range(slot, lesson_date, start_time, end_time)
        for slot in slots
    ):
        return True

    return any(
        _slot_is_available(slot)
        and _weekly_slot_contains_range(
            slot,
            local_start.weekday(),
            start_time,
            end_time,
        )
        for slot in slots
    )


def is_lesson_within_availability(school, instructor, starts_at, ends_at):
    slots = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )
    return is_lesson_within_availability_slots(slots, starts_at, ends_at)
