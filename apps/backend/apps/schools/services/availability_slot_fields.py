from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import InstructorAvailabilitySlot
from .time_ranges import merge_ranges, range_is_inside_ranges, subtract_ranges, time_to_minutes


def normalize_local_time(value):
    return timezone.localtime(value).time().replace(second=0, microsecond=0)


def availability_ranges_for_date(slots, date_value):
    """Minutes available on one date: the week and that date's exceptions merged, touching ranges joined, unavailable records cut out.

    The slot generator offers from these and booking checks against them, so a slot across 12:00 between 08-12 and 12-16 is both offered and accepted.
    """
    weekday = date_value.weekday()
    available_ranges = []
    blocked_ranges = []
    for slot in slots:
        if slot.date is None and slot.weekday != weekday:
            continue
        if slot.date is not None and slot.date != date_value:
            continue
        time_range = (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        if slot.is_available:
            available_ranges.append(time_range)
        else:
            blocked_ranges.append(time_range)
    return subtract_ranges(merge_ranges(available_ranges), blocked_ranges)


def get_instructor_availability_slots(school, instructor):
    return list(InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor))


def get_bookable_availability_slots(school, instructor):
    # A school closure is an unavailable row without an instructor and cuts every instructor's day.
    return list(
        InstructorAvailabilitySlot.objects.filter(
            Q(instructor=instructor) | Q(instructor__isnull=True, is_available=False),
            school=school,
        )
    )


def _build_weekly_slots(school, instructor, weekly_availability):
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
            InstructorAvailabilitySlot(
                school=school,
                instructor=instructor,
                weekday=weekday,
                starts_at=availability_range["from"],
                ends_at=availability_range["to"],
                is_available=True,
            )
            for availability_range in day_value["ranges"]
        )
    return slots


def _build_date_exception_slots(school, instructor, date_exceptions):
    return [
        InstructorAvailabilitySlot(
            school=school,
            instructor=instructor,
            date=item["date"],
            starts_at=item["starts_at"],
            ends_at=item["ends_at"],
            is_available=item["is_available"],
            note=item["note"],
        )
        for item in date_exceptions
    ]


def build_proposed_availability_slots(school, instructor, validated_data, current_slots):
    """The availability after the change: a part the request sends is rebuilt unsaved, the other part stays `current_slots`."""
    weekly_slots = (
        _build_weekly_slots(school, instructor, validated_data["weeklyAvailability"])
        if "weeklyAvailability" in validated_data
        else [slot for slot in current_slots if slot.date is None]
    )
    exception_slots = (
        _build_date_exception_slots(school, instructor, validated_data["dateExceptions"])
        if "dateExceptions" in validated_data
        else [slot for slot in current_slots if slot.date is not None]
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
        scope = (
            ("weeklyAvailability", slot.weekday)
            if slot.date is None
            else ("dateExceptions", slot.date)
        )
        grouped_slots.setdefault(scope, []).append(slot)

    for (field, scope_value), group in grouped_slots.items():
        ordered_slots = sorted(group, key=lambda slot: slot.starts_at)
        previous_slot = None
        for slot in ordered_slots:
            if previous_slot is not None and slot.starts_at < previous_slot.ends_at:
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

    return range_is_inside_ranges(
        time_to_minutes(normalize_local_time(starts_at)),
        time_to_minutes(normalize_local_time(ends_at)),
        availability_ranges_for_date(slots, local_start.date()),
    )


def is_lesson_within_availability(
    school, instructor, starts_at, ends_at, *, with_school_closures=False
):
    load = (
        get_bookable_availability_slots
        if with_school_closures
        else get_instructor_availability_slots
    )
    return is_lesson_within_availability_slots(load(school, instructor), starts_at, ends_at)
