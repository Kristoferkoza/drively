from datetime import datetime

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..selectors.object_scope import instructor_within_branch_scope
from ..slot_rules import SLOT_DURATION_CHOICES
from .lesson_slots import _availability_ranges_for_date, _lesson_ranges_for_date
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .time_ranges import (
    minutes_to_time,
    range_is_inside_ranges,
    range_overlaps,
    time_to_minutes,
)


def _get_bookable_slot_instructor(*, school, membership, instructor_uuid=None):
    if instructor_uuid:
        instructor = (
            SchoolStaffMembership.objects.select_related("user")
            .filter(
                school=school,
                user__uuid=instructor_uuid,
                status=SchoolStaffMembershipStatus.ACTIVE,
            )
            .first()
        )
        if instructor is None:
            raise ValidationError(
                {"instructorUuid": "Nie znaleziono instruktora w tej szkole."},
                code="instructor_not_found",
            )
        if not instructor.permissions.get("canTeachLessons"):
            raise ValidationError(
                {"instructorUuid": "Wybrany pracownik nie prowadzi jazd."}, code="not_an_instructor"
            )
        if instructor.id != membership.id and (
            not has_school_permission(membership, "canManageAvailability")
            or not instructor_within_branch_scope(membership, instructor)
        ):
            raise PermissionDenied(
                "Możesz zarządzać tylko własnymi slotami rezerwacji.", code="not_own_slots"
            )
        return instructor

    if membership.permissions.get("canTeachLessons"):
        return membership

    raise ValidationError(
        {"instructorUuid": "Wybierz instruktora, dla którego chcesz dodać sloty."},
        code="instructor_required",
    )


def _lock_bookable_slot_instructor(instructor):
    SchoolStaffMembership.objects.select_for_update(of=("self",)).get(pk=instructor.pk)


def _get_available_ranges_for_slot_window(school, instructor, date_value):
    instructor_slots = list(
        InstructorAvailabilitySlot.objects.filter(school=school, instructor=instructor)
    )
    return _availability_ranges_for_date(instructor_slots, date_value)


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
        (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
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
            {"durationMinutes": "Wybierz długość slotu: 60, 90 albo 120 minut."},
            code="invalid_slot_duration",
        )

    start_minutes = time_to_minutes(starts_at)
    end_minutes = time_to_minutes(ends_at)
    if end_minutes <= start_minutes:
        raise ValidationError(
            {"endTime": "Godzina zakończenia musi być późniejsza niż początek."},
            code="end_before_start",
        )

    total_minutes = end_minutes - start_minutes
    if total_minutes < duration_minutes:
        raise ValidationError(
            {"endTime": "Zakres musi pomieścić co najmniej jeden slot wybranej długości."},
            code="range_shorter_than_slot",
        )
    if total_minutes % duration_minutes != 0:
        raise ValidationError(
            {
                "endTime": (
                    "Zakres musi dzielić się równo na sloty. "
                    "Zmień godzinę zakończenia albo długość slotu, "
                    "aby nie zostawiać pustej przerwy."
                )
            },
            code="range_not_divisible_by_slot",
        )

    now = timezone.now()
    first_start = timezone.make_aware(datetime.combine(date_value, starts_at))
    if first_start <= now:
        raise ValidationError(
            {"date": "Sloty można dodać tylko dla przyszłych terminów."}, code="slot_date_in_past"
        )

    return start_minutes, end_minutes


def _validate_single_slot_window(*, date_value, starts_at, ends_at, duration_minutes):
    if duration_minutes not in SLOT_DURATION_CHOICES:
        raise ValidationError(
            {"durationMinutes": "Wybierz długość slotu: 60, 90 albo 120 minut."},
            code="invalid_slot_duration",
        )

    start_minutes = time_to_minutes(starts_at)
    end_minutes = time_to_minutes(ends_at)
    if end_minutes <= start_minutes:
        raise ValidationError(
            {"endTime": "Godzina zakończenia musi być późniejsza niż początek."},
            code="end_before_start",
        )

    if end_minutes - start_minutes != duration_minutes:
        raise ValidationError(
            {"durationMinutes": "Długość slotu musi odpowiadać zakresowi godzin."},
            code="duration_mismatches_range",
        )

    starts_at_datetime = timezone.make_aware(datetime.combine(date_value, starts_at))
    if starts_at_datetime <= timezone.now():
        raise ValidationError(
            {"date": "Sloty można dodać tylko dla przyszłych terminów."}, code="slot_date_in_past"
        )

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
                    "Nie znaleziono jednego z aktywnych slotów do usunięcia. "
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
                {"existingSlotUuidsToDelete": "Nie można usuwać slotów z przeszłości."},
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
                        "Nie można usunąć slotu, który został już zajęty przez lekcję."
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
                {"slots": "Proponowane sloty nie mogą na siebie nachodzić."}, code="slots_overlap"
            )
        date_ranges.append((start_minutes, end_minutes))


@transaction.atomic
def create_bookable_lesson_slots(*, school, membership, data):
    instructor = _get_bookable_slot_instructor(
        school=school,
        membership=membership,
        instructor_uuid=data.get("instructorUuid"),
    )
    _lock_bookable_slot_instructor(instructor)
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
    if not range_is_inside_ranges(start_minutes, end_minutes, available_ranges):
        raise ValidationError(
            {
                "startTime": (
                    "Wybrany zakres musi mieścić się w dostępności instruktora. "
                    "Sprawdź grafik albo dodaj dodatkową dostępność."
                )
            },
            code="outside_instructor_availability",
        )

    blocked_ranges = _get_instructor_lesson_ranges_for_date(school, instructor, date_value)
    existing_slot_ranges = _get_active_bookable_slot_ranges_for_date(
        school,
        instructor,
        date_value,
    )
    if range_overlaps(start_minutes, end_minutes, blocked_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z zaplanowaną jazdą instruktora."},
            code="slot_conflicts_with_lesson",
        )
    if range_overlaps(start_minutes, end_minutes, existing_slot_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z już wystawionym slotem rezerwacyjnym."},
            code="slot_conflicts_with_slot",
        )

    slots = []
    current = start_minutes
    while current + duration_minutes <= end_minutes:
        slots.append(
            InstructorBookableLessonSlot(
                school=school,
                instructor=instructor,
                date=date_value,
                starts_at=minutes_to_time(current),
                ends_at=minutes_to_time(current + duration_minutes),
                note=data.get("note", ""),
            )
        )
        current += duration_minutes

    created_slots = InstructorBookableLessonSlot.objects.bulk_create(slots)
    return instructor, created_slots


@transaction.atomic
def commit_generated_bookable_lesson_slots(*, school, membership, data):
    instructor = _get_bookable_slot_instructor(
        school=school,
        membership=membership,
        instructor_uuid=data.get("instructorUuid"),
    )
    _lock_bookable_slot_instructor(instructor)

    slot_payloads = data["slots"]
    slot_uuids_to_delete = data.get("existingSlotUuidsToDelete", [])
    note = data.get("note", "")
    _validate_generated_slots_do_not_overlap(slot_payloads)
    date_from, date_to = _get_slot_date_range(slot_payloads)
    existing_slots = _get_existing_slots_for_commit(
        school,
        instructor,
        date_from,
        date_to,
        slot_uuids_to_delete,
    )
    slots_to_delete = _get_requested_slots_to_delete(
        existing_slots=existing_slots,
        slot_uuids_to_delete=slot_uuids_to_delete,
    )
    slots_to_delete_by_id = {slot.id: slot for slot in slots_to_delete}
    active_existing_ranges_by_date = _build_ranges_by_date(
        slot for slot in existing_slots if slot.id not in slots_to_delete_by_id
    )

    dates_to_validate = {slot_payload["date"] for slot_payload in slot_payloads} | {
        slot.date for slot in slots_to_delete
    }
    lesson_ranges_by_date = {
        date_value: _get_instructor_lesson_ranges_for_date(
            school,
            instructor,
            date_value,
        )
        for date_value in sorted(dates_to_validate)
    }
    _validate_slots_to_delete_are_free(slots_to_delete, lesson_ranges_by_date)

    slots = []
    for slot_payload in slot_payloads:
        date_value = slot_payload["date"]
        start_minutes, end_minutes = _validate_single_slot_window(
            date_value=date_value,
            starts_at=slot_payload["startTime"],
            ends_at=slot_payload["endTime"],
            duration_minutes=slot_payload["durationMinutes"],
        )
        available_ranges = _get_available_ranges_for_slot_window(
            school,
            instructor,
            date_value,
        )
        if not range_is_inside_ranges(start_minutes, end_minutes, available_ranges):
            raise ValidationError(
                {
                    "slots": (
                        "Każdy slot musi mieścić się w dostępności instruktora. "
                        "Odśwież podgląd generatora i spróbuj ponownie."
                    )
                },
                code="outside_instructor_availability",
            )
        if range_overlaps(
            start_minutes,
            end_minutes,
            lesson_ranges_by_date.get(date_value, []),
        ):
            raise ValidationError(
                {"slots": "Jeden ze slotów koliduje z zaplanowaną jazdą."},
                code="slot_conflicts_with_lesson",
            )
        if range_overlaps(
            start_minutes,
            end_minutes,
            active_existing_ranges_by_date.get(date_value, []),
        ):
            raise ValidationError(
                {"slots": ("Jeden ze slotów koliduje z już wystawionym " "slotem rezerwacyjnym.")},
                code="slot_conflicts_with_slot",
            )
        slots.append(
            InstructorBookableLessonSlot(
                school=school,
                instructor=instructor,
                date=date_value,
                starts_at=minutes_to_time(start_minutes),
                ends_at=minutes_to_time(end_minutes),
                note=note,
            )
        )

    if slots_to_delete:
        InstructorBookableLessonSlot.objects.filter(
            pk__in=[slot.pk for slot in slots_to_delete],
        ).delete()
    created_slots = InstructorBookableLessonSlot.objects.bulk_create(slots)
    return instructor, created_slots, len(slots_to_delete)


@transaction.atomic
def hide_bookable_lesson_slot(*, school, membership, slot_uuid):
    slot = (
        InstructorBookableLessonSlot.objects.select_for_update(of=("self",))
        .select_related("instructor", "instructor__user")
        .filter(school=school, uuid=slot_uuid)
        .first()
    )
    if slot is None:
        raise ValidationError("Nie znaleziono slotu rezerwacyjnego.", code="slot_not_found")
    if slot.instructor_id != membership.id and (
        not has_school_permission(membership, "canManageAvailability")
        or not instructor_within_branch_scope(membership, slot.instructor)
    ):
        raise PermissionDenied(
            "Możesz ukrywać tylko własne sloty rezerwacyjne.", code="not_own_slot"
        )
    if not slot.is_active:
        return slot

    slot.is_active = False
    slot.save(update_fields=["is_active", "updated_at"])
    return slot


@transaction.atomic
def reschedule_bookable_lesson_slot(*, school, membership, slot_uuid, starts_at, ends_at):
    slot = (
        InstructorBookableLessonSlot.objects.select_for_update(of=("self",))
        .select_related("instructor", "instructor__user")
        .filter(school=school, uuid=slot_uuid)
        .first()
    )
    if slot is None:
        raise ValidationError("Nie znaleziono slotu rezerwacyjnego.", code="slot_not_found")
    if slot.instructor_id != membership.id and (
        not has_school_permission(membership, "canManageAvailability")
        or not instructor_within_branch_scope(membership, slot.instructor)
    ):
        raise PermissionDenied(
            "Możesz zmieniać tylko własne sloty rezerwacyjne.", code="not_own_slot"
        )
    if not slot.is_active:
        raise ValidationError(
            "Nie można zmienić ukrytego slotu rezerwacyjnego.", code="slot_hidden"
        )

    original_start = timezone.make_aware(datetime.combine(slot.date, slot.starts_at))
    if original_start <= timezone.now():
        raise ValidationError(
            {"startTime": "Nie można przenosić slotów z przeszłości."}, code="slot_in_past"
        )

    _lock_bookable_slot_instructor(slot.instructor)

    date_value = slot.date
    duration_minutes = time_to_minutes(ends_at) - time_to_minutes(starts_at)
    start_minutes, end_minutes = _validate_single_slot_window(
        date_value=date_value,
        starts_at=starts_at,
        ends_at=ends_at,
        duration_minutes=duration_minutes,
    )

    available_ranges = _get_available_ranges_for_slot_window(school, slot.instructor, date_value)
    if not range_is_inside_ranges(start_minutes, end_minutes, available_ranges):
        raise ValidationError(
            {
                "startTime": (
                    "Nowy zakres musi mieścić się w dostępności instruktora. "
                    "Sprawdź grafik albo dodaj dodatkową dostępność."
                )
            },
            code="outside_instructor_availability",
        )

    blocked_ranges = _get_instructor_lesson_ranges_for_date(school, slot.instructor, date_value)
    if range_overlaps(start_minutes, end_minutes, blocked_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z zaplanowaną jazdą instruktora."},
            code="slot_conflicts_with_lesson",
        )

    other_slot_ranges = [
        (time_to_minutes(other.starts_at), time_to_minutes(other.ends_at))
        for other in InstructorBookableLessonSlot.objects.filter(
            school=school,
            instructor=slot.instructor,
            date=date_value,
            is_active=True,
        ).exclude(pk=slot.pk)
    ]
    if range_overlaps(start_minutes, end_minutes, other_slot_ranges):
        raise ValidationError(
            {"startTime": "Ten zakres koliduje z już wystawionym slotem rezerwacyjnym."},
            code="slot_conflicts_with_slot",
        )

    slot.starts_at = minutes_to_time(start_minutes)
    slot.ends_at = minutes_to_time(end_minutes)
    slot.save(update_fields=["starts_at", "ends_at", "updated_at"])
    return slot
