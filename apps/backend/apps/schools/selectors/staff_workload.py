"""Read model for weekly instructor workload (SCH-SCHED-002).

Metric definitions:

- ``availableHours`` - the total availability hours of an instructor in a given
  week. Computed from the weekly schedule (``InstructorAvailabilitySlot``
  without a date) for each weekday, reduced by the weekly unavailability ranges
  on the same weekday, and then adjusted by the one-off exceptions for that day
  (``date`` set): available exceptions (``is_available=True``) add time,
  unavailable exceptions (``is_available=False``, e.g. leave) subtract time
  regardless of the weekly schedule.
- ``scheduledHours`` - the total duration of the instructor's scheduled driving
  lessons (``DrivingLessonStatus.SCHEDULED``) in the week.
- ``freeHours`` - ``max(availableHours - scheduledHours, 0)``.
- ``queueCount`` - active students assigned to the instructor, counted from the
  assignments themselves (see ``selectors/staff_counts.py``)
  (an existing, denormalized field - the queue of assigned students).

The week runs from Monday (ISO) through Sunday inclusive. Rows cover active
staff members whose permissions grant ``canTeachLessons`` - staff without it
have no availability and no driving lessons, so they are not useful in this
view. The key is read directly; it used to be reached through the ``is_instructor``
role attribute, which was this exact key wearing another name.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta

from django.db.models import Prefetch, Q
from django.utils import timezone

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..services.time_ranges import merge_ranges, subtract_ranges, time_to_minutes
from .staff import apply_staff_scope
from .staff_counts import with_active_students_count

WEEK_LENGTH_DAYS = 7


def week_start_for(value: date) -> date:
    """Return the Monday on or before ``value``."""
    return value - timedelta(days=value.weekday())


def resolve_week_start(raw_value: str | None) -> date:
    """Parse an optional ISO date query param into a Monday week start.

    Falls back to the current week when the value is missing or invalid.
    """
    if raw_value:
        try:
            return week_start_for(date.fromisoformat(raw_value))
        except ValueError:
            pass
    return week_start_for(timezone.localdate())


def _week_datetime_bounds(week_start: date) -> tuple[datetime, datetime]:
    week_end = week_start + timedelta(days=WEEK_LENGTH_DAYS)
    return (
        timezone.make_aware(datetime.combine(week_start, time.min)),
        timezone.make_aware(datetime.combine(week_end, time.min)),
    )


def _minute_ranges(slots, *, matches) -> list[tuple[int, int]]:
    return merge_ranges(
        (time_to_minutes(slot.starts_at), time_to_minutes(slot.ends_at))
        for slot in slots
        if matches(slot)
    )


def _is_weekly_slot(slot, weekday, *, is_available):
    return slot.date is None and slot.weekday == weekday and slot.is_available == is_available


def _is_date_slot(slot, day, *, is_available):
    return slot.date == day and slot.is_available == is_available


def available_minutes_for_day(slots, day: date) -> int:
    weekday = day.weekday()
    weekly_available = _minute_ranges(
        slots, matches=lambda slot: _is_weekly_slot(slot, weekday, is_available=True)
    )
    weekly_blocked = _minute_ranges(
        slots, matches=lambda slot: _is_weekly_slot(slot, weekday, is_available=False)
    )
    base_ranges = subtract_ranges(weekly_available, weekly_blocked)

    date_available = _minute_ranges(
        slots, matches=lambda slot: _is_date_slot(slot, day, is_available=True)
    )
    date_blocked = _minute_ranges(
        slots, matches=lambda slot: _is_date_slot(slot, day, is_available=False)
    )
    combined_ranges = merge_ranges([*base_ranges, *date_available])
    final_ranges = subtract_ranges(combined_ranges, date_blocked)
    return sum(end - start for start, end in final_ranges)


def available_hours_for_week(slots, week_start: date) -> float:
    total_minutes = sum(
        available_minutes_for_day(slots, week_start + timedelta(days=offset))
        for offset in range(WEEK_LENGTH_DAYS)
    )
    return round(total_minutes / 60, 2)


def scheduled_hours_for_lessons(lessons) -> float:
    total_seconds = sum((lesson.ends_at - lesson.starts_at).total_seconds() for lesson in lessons)
    return round(total_seconds / 3600, 2)


def _build_row(membership: SchoolStaffMembership, week_start: date) -> dict:
    slots = membership.prefetched_workload_availability_slots
    lessons = membership.prefetched_workload_lessons

    available_hours = available_hours_for_week(slots, week_start)
    scheduled_hours = scheduled_hours_for_lessons(lessons)
    return {
        "membership": membership,
        "availableHours": available_hours,
        "scheduledHours": scheduled_hours,
        "freeHours": max(round(available_hours - scheduled_hours, 2), 0),
        "queueCount": membership.active_students_count,
        "categories": membership.categories or [],
    }


def build_instructor_workload_rows(*, membership, week_start: date) -> list[dict]:
    """Weekly workload rows for the team this membership may see (KAD-02).

    Takes a membership rather than a school for the same reason the roster does:
    an instructor's workload view is their own week, not a board of who on the
    team still has free hours.
    """
    week_end_date = week_start + timedelta(days=WEEK_LENGTH_DAYS)
    week_starts_at, week_ends_at = _week_datetime_bounds(week_start)

    # The instructor role can only be resolved in Python: it is derived from
    # the JSON `permissions` map (QA-WEB-036), not a column the database can
    # filter on directly, so the role check runs after the query materializes
    # rather than as a `.filter(...)` clause.
    memberships = [
        candidate
        for candidate in with_active_students_count(
            apply_staff_scope(
                SchoolStaffMembership.objects.filter(
                    school=membership.school,
                    status=SchoolStaffMembershipStatus.ACTIVE,
                ),
                membership,
            )
        )
        .select_related("user")
        .prefetch_related(
            Prefetch(
                "availability_slots",
                queryset=InstructorAvailabilitySlot.objects.filter(
                    Q(date__isnull=True) | Q(date__gte=week_start, date__lt=week_end_date)
                ),
                to_attr="prefetched_workload_availability_slots",
            ),
            Prefetch(
                "driving_lessons",
                queryset=DrivingLesson.objects.filter(
                    status=DrivingLessonStatus.SCHEDULED,
                    starts_at__gte=week_starts_at,
                    starts_at__lt=week_ends_at,
                ),
                to_attr="prefetched_workload_lessons",
            ),
        )
        .order_by("user__last_name", "user__first_name", "user__email")
        if has_school_permission(candidate, "canTeachLessons")
    ]
    return [_build_row(membership, week_start) for membership in memberships]
