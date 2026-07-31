"""Nearest free lesson slot per school, for the public search results.

A price tells a learner what a course costs; it does not tell them whether the
school can take them this month. That answer lives in the bookable slots the
school publishes, so the search result carries it (L26-DISC-02).

Two facts about the data shape this module:

1. **A booked slot stays active.** Booking does not flip ``is_active``; it
   creates a lesson that overlaps the slot. Reading ``is_active`` alone would
   therefore advertise taken hours as free, so the lessons have to be subtracted.
2. **Most schools publish nothing.** Schools imported from the register have no
   Drively account, so the honest answer for them is "no date", and the result
   card offers contact instead of inventing availability.

Cost is two queries for the whole page rather than two per school: slots and
lessons are fetched in bulk and matched in memory. The window is deliberately
short - a first free hour seven weeks out is not an argument for choosing a
school, and the contact route serves the learner better than a distant date.
"""

from __future__ import annotations

from datetime import datetime, timedelta

from django.utils import timezone

from ...models import DrivingLesson, InstructorBookableLessonSlot
from ...services.lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from ...services.time_ranges import range_overlaps, time_to_minutes

NEAREST_AVAILABILITY_WINDOW_DAYS = 30


def _lesson_ranges_by_instructor_and_date(school_ids, *, date_from, date_to):
    """Busy minute ranges, keyed by (instructor, day)."""
    start_bound = timezone.make_aware(datetime.combine(date_from, datetime.min.time()))
    end_bound = timezone.make_aware(datetime.combine(date_to, datetime.max.time()))

    ranges: dict[tuple[int, object], list[tuple[int, int]]] = {}
    lessons = DrivingLesson.objects.filter(
        school_id__in=school_ids,
        instructor_id__isnull=False,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__lt=end_bound,
        ends_at__gt=start_bound,
    ).only("instructor_id", "starts_at", "ends_at")

    for lesson in lessons:
        starts_at = timezone.localtime(lesson.starts_at)
        ends_at = timezone.localtime(lesson.ends_at)
        key = (lesson.instructor_id, starts_at.date())
        ranges.setdefault(key, []).append(
            (
                time_to_minutes(starts_at.time()),
                time_to_minutes(ends_at.time()),
            )
        )
    return ranges


def get_nearest_availability_by_school(schools):
    """Map school id -> nearest free slot, for schools that have one.

    A school missing from the map either publishes no slots or has none free in
    the window; both are the same answer to the learner, so the caller does not
    need to tell them apart.
    """
    school_ids = [school.id for school in schools]
    if not school_ids:
        return {}

    now = timezone.localtime()
    today = now.date()
    horizon = today + timedelta(days=NEAREST_AVAILABILITY_WINDOW_DAYS)

    slots = (
        InstructorBookableLessonSlot.objects.filter(
            school_id__in=school_ids,
            is_active=True,
            date__gte=today,
            date__lte=horizon,
        )
        .only(
            "school_id",
            "instructor_id",
            "date",
            "starts_at",
            "ends_at",
            "updated_at",
        )
        .order_by("date", "starts_at", "id")
    )

    busy = _lesson_ranges_by_instructor_and_date(
        school_ids,
        date_from=today,
        date_to=horizon,
    )

    nearest: dict[int, dict] = {}
    schedule_touched: dict[int, datetime] = {}
    now_minutes = time_to_minutes(now.time())

    for slot in slots:
        # The freshness date reads every slot in the window, not just the free
        # ones: a school whose hours are all taken still keeps its calendar.
        previous = schedule_touched.get(slot.school_id)
        if previous is None or slot.updated_at > previous:
            schedule_touched[slot.school_id] = slot.updated_at

        if slot.school_id in nearest:
            continue
        starts = time_to_minutes(slot.starts_at)
        if slot.date == today and starts <= now_minutes:
            continue
        # The whole slot, not just its first minute: a lesson booked halfway
        # through it still takes the hour.
        if range_overlaps(
            starts,
            time_to_minutes(slot.ends_at),
            busy.get((slot.instructor_id, slot.date), []),
        ):
            continue

        nearest[slot.school_id] = {"date": slot.date, "starts_at": slot.starts_at}

    return {
        school_id: {**value, "schedule_updated_at": schedule_touched.get(school_id)}
        for school_id, value in nearest.items()
    }
