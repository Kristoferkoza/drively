from django.utils import timezone

from ..models import DrivingLesson, InstructorAvailabilitySlot
from ..presenters.users import get_user_display_name
from ..selectors.lessons import apply_instructor_lesson_scope, get_driving_lesson_queryset
from .availability_slot_fields import (
    _build_exception_slot_dicts,
    _slot_date,
    _slot_ends_at,
    _slot_is_available,
    _slot_starts_at,
    is_lesson_within_availability_slots,
    normalize_local_time,
)
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES

OUT_OF_REACH_STUDENT = "kursant poza Twoim zasięgiem"
# Spelled out because `str.capitalize()` would lowercase the courtesy "Twoim".
OUT_OF_REACH_STUDENT_NAME = "Kursant poza Twoim zasięgiem"


def _format_lesson_conflict(lesson, *, named=True):
    starts_at = timezone.localtime(lesson.starts_at)
    ends_at = timezone.localtime(lesson.ends_at)
    student_name = _get_student_name(lesson) if named else OUT_OF_REACH_STUDENT
    return f"{starts_at:%d.%m.%Y} {starts_at:%H:%M}-{ends_at:%H:%M} ({student_name})"


def _get_student_name(lesson):
    student = lesson.get_student()
    if student is None:
        return "Kursant nieprzypisany"
    return get_user_display_name(student)


def _format_lesson_preview(lesson, *, named=True, lesson_payload=None):
    starts_at = timezone.localtime(lesson.starts_at)
    ends_at = timezone.localtime(lesson.ends_at)
    return {
        "uuid": str(lesson.uuid),
        "date": starts_at.date().isoformat(),
        "from": starts_at.strftime("%H:%M"),
        "to": ends_at.strftime("%H:%M"),
        "studentName": _get_student_name(lesson) if named else OUT_OF_REACH_STUDENT_NAME,
        "summary": _format_lesson_conflict(lesson, named=named),
        # The whole lesson with the reader's actions on it; None for one the reader may not open.
        "lesson": lesson_payload,
    }


def lessons_named_to(lessons, viewer_membership):
    """The subset of `lessons` whose learner may be named to this reader.

    The school-level preview reads every branch, so a member scoped to one could otherwise force a collision and read a name off a lesson they cannot open.
    """
    if viewer_membership is None:
        return set()
    return set(
        apply_instructor_lesson_scope(
            DrivingLesson.objects.filter(pk__in=[lesson.pk for lesson in lessons]),
            viewer_membership,
        ).values_list("pk", flat=True)
    )


def get_availability_conflicting_lessons(
    school,
    instructor,
    proposed_slots,
    conflict_windows=None,
    previous_slots=None,
):
    # The full lesson queryset, because the preview hands each named lesson to the lesson serializer.
    lessons = get_driving_lesson_queryset().filter(
        school=school,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__gt=timezone.now(),
    )
    if instructor is not None:
        lessons = lessons.filter(instructor=instructor)

    # Report only lessons this change actually breaks: they were within the
    # previous availability but fall outside the new one. Lessons already outside
    # the schedule (soft model) are not reported again when editing another day.
    return [
        lesson
        for lesson in lessons.order_by("starts_at", "id")
        if _lesson_overlaps_conflict_windows(lesson, conflict_windows)
        and (
            previous_slots is None
            or is_lesson_within_availability_slots(
                previous_slots,
                lesson.starts_at,
                lesson.ends_at,
            )
        )
        and not is_lesson_within_availability_slots(
            proposed_slots,
            lesson.starts_at,
            lesson.ends_at,
        )
    ]


def _lesson_overlaps_conflict_windows(lesson, conflict_windows):
    if conflict_windows is None:
        return True
    if not conflict_windows:
        return False

    local_start = timezone.localtime(lesson.starts_at)
    local_end = timezone.localtime(lesson.ends_at)
    if local_start.date() != local_end.date():
        return True

    lesson_date = local_start.date()
    start_time = normalize_local_time(lesson.starts_at)
    end_time = normalize_local_time(lesson.ends_at)

    return any(
        window["date"] == lesson_date
        and start_time < window["ends_at"]
        and end_time > window["starts_at"]
        for window in conflict_windows
    )


def _date_exception_signature(slot):
    return (
        _slot_date(slot),
        _slot_starts_at(slot),
        _slot_ends_at(slot),
        _slot_is_available(slot),
    )


def _subtract_slot_signatures(left, right):
    remaining = list(right)
    difference = []
    for signature in left:
        try:
            index = remaining.index(signature)
        except ValueError:
            difference.append(signature)
            continue
        del remaining[index]
    return difference


def _signature_to_conflict_window(signature):
    date_value, starts_at, ends_at, _is_available = signature
    return {
        "date": date_value,
        "starts_at": starts_at,
        "ends_at": ends_at,
    }


def _build_date_exception_conflict_windows(existing_slots, proposed_slots):
    existing_signatures = [_date_exception_signature(slot) for slot in existing_slots]
    proposed_signatures = [_date_exception_signature(slot) for slot in proposed_slots]

    added_signatures = _subtract_slot_signatures(
        proposed_signatures,
        existing_signatures,
    )
    removed_signatures = _subtract_slot_signatures(
        existing_signatures,
        proposed_signatures,
    )

    risky_signatures = [signature for signature in added_signatures if not signature[3]]
    risky_signatures.extend(signature for signature in removed_signatures if signature[3])
    return [_signature_to_conflict_window(signature) for signature in risky_signatures]


def _build_conflict_windows_for_validated_data(school, instructor, validated_data):
    if "weeklyAvailability" in validated_data:
        return None
    if "dateExceptions" not in validated_data:
        return []

    existing_slots = list(
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=instructor,
            date__isnull=False,
        )
    )
    proposed_slots = _build_exception_slot_dicts(
        school,
        instructor,
        validated_data["dateExceptions"],
    )
    return _build_date_exception_conflict_windows(existing_slots, proposed_slots)


def _build_conflict_windows_for_created_date_exception(
    date_value,
    starts_at,
    ends_at,
    is_available,
):
    if is_available:
        return []
    return [
        {
            "date": date_value,
            "starts_at": starts_at,
            "ends_at": ends_at,
        }
    ]


def _build_conflict_windows_for_deleted_date_exception(slot):
    if not slot.is_available:
        return []
    return [
        {
            "date": slot.date,
            "starts_at": slot.starts_at,
            "ends_at": slot.ends_at,
        }
    ]
