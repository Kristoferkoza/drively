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
    get_instructor_availability_slots,
    validate_availability_slot_overlaps,
)


def create_availability_date_exception(
    school, instructor, validated_data, *, viewer_membership=None
):
    exception = InstructorAvailabilitySlot(
        school=school,
        instructor=instructor,
        date=validated_data["date"],
        starts_at=validated_data["starts_at"],
        ends_at=validated_data["ends_at"],
        is_available=validated_data["is_available"],
        note=validated_data["note"],
    )
    current_slots = get_instructor_availability_slots(school, instructor)
    proposed_slots = [*current_slots, exception]
    validate_availability_slot_overlaps(proposed_slots)
    conflict_windows = _build_conflict_windows_for_created_date_exception(
        exception.date,
        exception.starts_at,
        exception.ends_at,
        exception.is_available,
    )
    _reject_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        viewer_membership,
        previous_slots=current_slots,
    )

    exception.save()
    return exception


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
    current_slots = get_instructor_availability_slots(school, instructor)
    proposed_slots = [current for current in current_slots if current.id != slot.id]
    conflict_windows = _build_conflict_windows_for_deleted_date_exception(slot)
    _reject_conflicting_lessons(
        school,
        instructor,
        proposed_slots,
        conflict_windows,
        viewer_membership,
        previous_slots=current_slots,
    )

    slot.delete()
    return slot


@transaction.atomic
def replace_availability_slots(school, instructor, validated_data, *, viewer_membership=None):
    proposed_slots = validate_availability_change_conflicts(
        school, instructor, validated_data, viewer_membership=viewer_membership
    )

    base_queryset = InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    )
    if "weeklyAvailability" in validated_data:
        base_queryset.filter(date__isnull=True).delete()
    if "dateExceptions" in validated_data:
        base_queryset.filter(date__isnull=False).delete()
    # The kept part of the schedule is the rows already stored; only the rebuilt part is new.
    InstructorAvailabilitySlot.objects.bulk_create(
        [slot for slot in proposed_slots if slot.pk is None]
    )
