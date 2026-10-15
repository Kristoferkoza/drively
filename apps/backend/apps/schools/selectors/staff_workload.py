"""Read model for weekly instructor workload, Monday through Sunday.

``availableHours`` is the weekly schedule less its unavailability ranges and then adjusted by that day's one-off exceptions, ``scheduledHours`` the scheduled lessons, ``freeHours`` the difference floored at zero, and rows cover active staff holding ``canTeachLessons``, who are the only ones with availability at all.
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta
from operator import itemgetter

from django.db.models import Prefetch, Q
from django.utils import timezone

from apps.common.row_sorting import sort_rows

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
    # The prefetches and the count are attached by the workload queryset.
    slots = membership.prefetched_workload_availability_slots  # type: ignore[attr-defined]
    lessons = membership.prefetched_workload_lessons  # type: ignore[attr-defined]

    available_hours = available_hours_for_week(slots, week_start)
    scheduled_hours = scheduled_hours_for_lessons(lessons)
    return {
        "membership": membership,
        "availableHours": available_hours,
        "scheduledHours": scheduled_hours,
        "freeHours": max(round(available_hours - scheduled_hours, 2), 0),
        "queueCount": membership.active_students_count,  # type: ignore[attr-defined]
        "categories": membership.categories or [],
    }


def build_instructor_workload_rows(*, membership, week_start: date) -> list[dict]:
    """Weekly workload rows for the team this membership may see.

    A membership rather than a school, because an instructor's workload view is their own week and not a board of the team's free hours.
    """
    week_end_date = week_start + timedelta(days=WEEK_LENGTH_DAYS)
    week_starts_at, week_ends_at = _week_datetime_bounds(week_start)

    # The instructor key lives in the JSON `permissions` map rather than a
    # column, so the check runs after the query materializes.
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


# What a column header of the workload table sorts by, keyed by its `sortBy` value.
WORKLOAD_SORT_KEYS = {
    "available": itemgetter("availableHours"),
    "scheduled": itemgetter("scheduledHours"),
    "free-hours": itemgetter("freeHours"),
    "queue": itemgetter("queueCount"),
}


def sort_workload_rows(rows: list[dict], sort_by: str | None) -> list[dict]:
    """The most free hours first unless the reader picked a column; the surname order breaks ties.

    The view exists to decide who takes the next learner this week, which an alphabetical list hides.
    """
    return sort_rows(rows, sort_by, WORKLOAD_SORT_KEYS, default="free-hours-desc")
