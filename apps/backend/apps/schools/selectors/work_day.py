"""What a member of staff has on today, per school they work at.

Composed from what the person holds rather than what their position is called, so office work honestly gets zeros and the home screen hides the blocks that are zero.
"""

from apps.common.db_scope import set_current_school

from ..models import DrivingLesson, DrivingLessonStatus
from ..services.lesson_documentation.access import (
    apply_outstanding_documentation_scope,
)
from .common import get_active_staff_memberships
from .lesson_documentation import (
    entry_awaits_learner,
    entry_due_level,
    outstanding_official_entries,
)
from .lessons import remaining_today_q


def documentation_backlog(membership, *, now):
    """What documentation this member can see is still outstanding, and how much of it is late.

    Late is what `entry_due_level` calls due, the threshold the reminders and the inbox use; the scope is the outstanding list's, so a teaching member counts only their own lessons.
    """
    entries = list(
        apply_outstanding_documentation_scope(
            outstanding_official_entries(now=now).filter(school=membership.school),
            membership,
        )
    )
    return {
        "outstanding": len(entries),
        "overdue": sum(
            1
            for entry in entries
            if entry_due_level(entry, now=now) and not entry_awaits_learner(entry)
        ),
    }


def work_day_for(user, *, now):
    """One entry per active membership, in the order the memberships come.

    The memberships arrive as a list from ``scope_bootstrap()`` so they are not re-read under the restricted role, and the scope is then set per school from the membership just proved: no table read below carries a policy today, but the first enrolment query added here would silently return nothing.
    """
    entries = []

    for membership in get_active_staff_memberships(user):
        set_current_school(membership.school_id)

        # Only this person's own lessons: `instructor` is the membership, so a
        # colleague's day never leaks into this count.
        # Still ahead or under way, so the next one is a lesson that has not ended.
        todays_lessons = DrivingLesson.objects.filter(
            remaining_today_q(now),
            instructor=membership,
            status=DrivingLessonStatus.SCHEDULED,
        ).order_by("starts_at")

        backlog = documentation_backlog(membership, now=now)

        entries.append(
            {
                "school_uuid": membership.school.uuid,
                "school_slug": membership.school.slug,
                "school_name": membership.school.name,
                "lessons_today": todays_lessons.count(),
                "next_lesson_at": todays_lessons.values_list("starts_at", flat=True).first(),
                "outstanding_documentation": backlog["outstanding"],
                "overdue_documentation": backlog["overdue"],
                "active_students": membership.active_students_count,
            }
        )

    return entries
