from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
)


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
        _slot_is_available(slot)
        and _slot_contains_range(slot, lesson_date, start_time, end_time)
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
        for availability_range in day_value["ranges"]:
            slots.append(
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


def _format_lesson_conflict(lesson):
    starts_at = timezone.localtime(lesson.starts_at)
    ends_at = timezone.localtime(lesson.ends_at)
    student = lesson.enrollment.user
    student_name = f"{student.first_name} {student.last_name}".strip() or student.email
    return f"{starts_at:%d.%m.%Y} {starts_at:%H:%M}-{ends_at:%H:%M} ({student_name})"


def validate_availability_change_conflicts(school, instructor, validated_data):
    proposed_slots = build_proposed_availability_slots(school, instructor, validated_data)
    lessons = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at__gt=timezone.now(),
    ).select_related("enrollment", "enrollment__user")
    if instructor is not None:
        lessons = lessons.filter(instructor=instructor)

    conflicting_lessons = [
        lesson
        for lesson in lessons.order_by("starts_at", "id")
        if not is_lesson_within_availability_slots(
            proposed_slots,
            lesson.starts_at,
            lesson.ends_at,
        )
    ]
    if not conflicting_lessons:
        return

    examples = [_format_lesson_conflict(lesson) for lesson in conflicting_lessons[:3]]
    extra_count = len(conflicting_lessons) - len(examples)
    suffix = f" oraz {extra_count} kolejne" if extra_count > 0 else ""
    raise ValidationError(
        {
            "conflicts": [
                "Zmiana dostępności koliduje z zaplanowanymi lekcjami: "
                f"{', '.join(examples)}{suffix}. Najpierw przełóż albo odwołaj te lekcje."
            ]
        }
    )


def replace_availability_slots(school, instructor, validated_data):
    validate_availability_change_conflicts(school, instructor, validated_data)

    base_queryset = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )

    if "weeklyAvailability" in validated_data:
        base_queryset.filter(date__isnull=True).delete()
        weekly_slots = [
            InstructorAvailabilitySlot(
                school=item["school"],
                instructor=item["instructor"],
                weekday=item["weekday"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in _build_weekly_slot_dicts(
                school,
                instructor,
                validated_data["weeklyAvailability"],
            )
        ]
        InstructorAvailabilitySlot.objects.bulk_create(weekly_slots)

    if "dateExceptions" in validated_data:
        base_queryset.filter(date__isnull=False).delete()
        exception_slots = [
            InstructorAvailabilitySlot(
                school=item["school"],
                instructor=item["instructor"],
                date=item["date"],
                starts_at=item["starts_at"],
                ends_at=item["ends_at"],
                is_available=item["is_available"],
                note=item["note"],
            )
            for item in _build_exception_slot_dicts(
                school,
                instructor,
                validated_data["dateExceptions"],
            )
        ]
        InstructorAvailabilitySlot.objects.bulk_create(exception_slots)
