from django.db import transaction
from django.shortcuts import get_object_or_404

from ..models import InstructorAvailabilitySlot
from .availability_conflicts import (
    _build_conflict_windows_for_created_date_exception,
    _build_conflict_windows_for_deleted_date_exception,
)
from .availability_previews import (
    _reject_conflicting_lessons,
    validate_availability_change_conflicts,
)
from .availability_slot_fields import (
    _build_exception_slot_dicts,
    _build_weekly_slot_dicts,
    validate_availability_slot_overlaps,
)


def _build_proposed_slots_with_created_date_exception(
    school,
    instructor,
    date_value,
    starts_at,
    ends_at,
    is_available,
    note,
):
    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        )
    )
    return [
        *existing_slots,
        {
            "school": school,
            "instructor": instructor,
            "weekday": None,
            "date": date_value,
            "starts_at": starts_at,
            "ends_at": ends_at,
            "is_available": is_available,
            "note": note,
        },
    ]


def create_availability_date_exception(
    school, instructor, validated_data, *, viewer_membership=None
):
    date_value = validated_data["date"]
    starts_at = validated_data["starts_at"]
    ends_at = validated_data["ends_at"]
    is_available = validated_data["is_available"]
    note = validated_data["note"]

    proposed_slots = _build_proposed_slots_with_created_date_exception(
        school,
        instructor,
        date_value,
        starts_at,
        ends_at,
        is_available,
        note,
    )
    validate_availability_slot_overlaps(proposed_slots)
    conflict_windows = _build_conflict_windows_for_created_date_exception(
        date_value,
        starts_at,
        ends_at,
        is_available,
    )
    _reject_conflicting_lessons(
        school, instructor, proposed_slots, conflict_windows, viewer_membership
    )

    return InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=date_value,
        starts_at=starts_at,
        ends_at=ends_at,
        is_available=is_available,
        note=note,
    )


def delete_availability_date_exception(
    school, instructor, exception_uuid, *, viewer_membership=None
):
    slot = get_object_or_404(
        InstructorAvailabilitySlot,
        school=school,
        instructor=instructor,
        uuid=exception_uuid,
        date__isnull=False,
    )
    proposed_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
        ).exclude(id=slot.id)
    )
    conflict_windows = _build_conflict_windows_for_deleted_date_exception(slot)
    _reject_conflicting_lessons(
        school, instructor, proposed_slots, conflict_windows, viewer_membership
    )

    slot.delete()
    return slot


@transaction.atomic
def replace_availability_slots(school, instructor, validated_data, *, viewer_membership=None):
    validate_availability_change_conflicts(
        school, instructor, validated_data, viewer_membership=viewer_membership
    )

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
