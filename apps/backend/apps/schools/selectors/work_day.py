"""What a member of staff has on today, per school they work at.

Composed from what the person holds, never from what their position is called:
somebody with no lessons assigned simply gets zeros, which is the honest answer
for office work and needs no role to produce. The home screen hides a sub-block
whose number is zero, so an office member sees the school and the way in, and an
instructor sees their day.
"""

from apps.common.day_bounds import get_local_day_bounds
from apps.common.db_scope import set_current_school

from ..models import DrivingLesson
from ..models.choices import DrivingLessonStatus
from ..services.lesson_documentation.access import (
    apply_outstanding_documentation_scope,
)
from .common import get_active_staff_memberships
from .lesson_documentation import outstanding_official_entries


def work_day_for(user, *, now):
    """One entry per active membership, in the order the memberships come.

    ``get_active_staff_memberships`` has already run inside ``scope_bootstrap()``
    and returned a list, precisely so those rows are not re-evaluated under the
    restricted role. That list also carries ``active_students_count``, which is
    counted over enrolments, a table that does have a policy on it.

    The scope is then set per school, from the membership that was just proved
    rather than from anything a caller supplied (L26-SEC-07). Be precise about
    what that buys today: neither ``schools_drivinglesson`` nor the official
    entry table is among the twelve tables carrying policies, so removing the
    call leaves this suite green, and that was checked rather than assumed. It
    stays because every other panel read is written this way, and because the
    first query added here that touches an enrolment would otherwise return
    nothing at all, silently, which is a failure this repository has already
    paid for once.
    """
    day_start, day_end = get_local_day_bounds(now.date())
    entries = []

    for membership in get_active_staff_memberships(user):
        set_current_school(membership.school_id)

        # Only this person's own lessons: `instructor` is the membership, so a
        # colleague's day never leaks into this count.
        todays_lessons = DrivingLesson.objects.filter(
            instructor=membership,
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gte=day_start,
            starts_at__lt=day_end,
        ).order_by("starts_at")

        # The same scope the outstanding list uses, so a teaching member counts
        # only their own lessons' documentation and never the school's PII.
        outstanding = apply_outstanding_documentation_scope(
            outstanding_official_entries(now=now).filter(school=membership.school),
            membership,
        )

        entries.append(
            {
                "school_uuid": membership.school.uuid,
                "school_slug": membership.school.slug,
                "school_name": membership.school.name,
                "lessons_today": todays_lessons.count(),
                "next_lesson_at": todays_lessons.values_list("starts_at", flat=True).first(),
                "outstanding_documentation": outstanding.count(),
                "active_students": membership.active_students_count,
            }
        )

    return entries
