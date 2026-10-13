"""Dashboard payload composition."""

from django.utils import timezone

from ...permissions import has_work_permission
from ...presenters.availability import (
    build_weekly_availability,
    empty_weekly_availability,
)
from ..availability import get_availability_slots
from ..operations_inbox import count_school_operations_inbox
from ..service_sla import dashboard_overdue_counts
from .announcements import get_school_dashboard_announcements
from .finances import get_school_dashboard_finances
from .instructor_proposals import get_pending_instructor_assignment_proposals
from .lessons import (
    get_instructor_pending_lesson_completions,
    get_instructor_today_lessons,
    get_school_dashboard_lessons,
    get_school_pending_lesson_completions,
    get_school_today_lessons,
    get_school_tomorrow_lessons,
)
from .pricing import get_school_dashboard_pricing
from .reviews import get_school_dashboard_reviews
from .staff import get_school_dashboard_staff
from .students import (
    DASHBOARD_PREVIEW_LIMIT,
    get_instructor_dashboard_students,
    get_school_dashboard_students,
    get_students_waiting_for_instructor,
    get_students_waiting_for_instructor_count,
    get_students_without_first_lesson,
    get_students_without_first_lesson_count,
)
from .vehicles import get_school_dashboard_vehicles

# The upcoming tile shows fewer rows than the others; its count is still the whole set.
UPCOMING_PREVIEW_LIMIT = 4


def _preview_and_count(queryset, limit=DASHBOARD_PREVIEW_LIMIT):
    return list(queryset[:limit]), queryset.count()


def build_school_dashboard_payload(membership):
    school = membership.school
    permissions = membership.permissions or {}
    # One instant for both lesson groups, so a lesson ending now lands in exactly one.
    now = timezone.now()
    upcoming, upcoming_count = _preview_and_count(
        get_school_dashboard_lessons(membership), UPCOMING_PREVIEW_LIMIT
    )
    tomorrow, tomorrow_count = _preview_and_count(get_school_tomorrow_lessons(membership))
    pending, pending_count = _preview_and_count(
        get_school_pending_lesson_completions(membership, now=now)
    )
    proposals, proposals_count = _preview_and_count(
        get_pending_instructor_assignment_proposals(membership)
    )
    return {
        "upcomingLessons": upcoming,
        "upcomingLessonsCount": upcoming_count,
        "tomorrowLessons": tomorrow,
        "tomorrowLessonsCount": tomorrow_count,
        "todayLessonsCount": get_school_today_lessons(membership, now=now).count(),
        "myTodayLessons": list(
            get_instructor_today_lessons(membership, now=now)[:DASHBOARD_PREVIEW_LIMIT]
        ),
        "pendingLessons": pending,
        "pendingLessonsCount": pending_count,
        # The instructor's own queue, which the mobile work screen lists.
        "myPendingLessons": list(
            get_instructor_pending_lesson_completions(membership, now=now)[:DASHBOARD_PREVIEW_LIMIT]
        ),
        "myStudents": list(get_instructor_dashboard_students(membership)),
        "studentsWaitingForInstructor": list(
            get_students_waiting_for_instructor(membership),
        ),
        "studentsWaitingForInstructorCount": get_students_waiting_for_instructor_count(
            membership,
        ),
        "studentsWithoutFirstLesson": list(
            get_students_without_first_lesson(membership),
        ),
        "studentsWithoutFirstLessonCount": get_students_without_first_lesson_count(
            membership,
        ),
        "pendingInstructorProposals": proposals,
        "pendingInstructorProposalsCount": proposals_count,
        **dashboard_overdue_counts(membership, now=now),
        **count_school_operations_inbox(membership),
        "announcements": get_school_dashboard_announcements(school),
        "students": get_school_dashboard_students(membership),
        "staff": get_school_dashboard_staff(school, permissions),
        "vehicles": get_school_dashboard_vehicles(membership, permissions),
        "finances": get_school_dashboard_finances(membership, permissions),
        "reviews": get_school_dashboard_reviews(school, permissions),
        "pricing": get_school_dashboard_pricing(school, permissions),
        "myAvailability": (
            build_weekly_availability(list(get_availability_slots(school, membership)))
            if has_work_permission(permissions, "canTeachLessons")
            else empty_weekly_availability()
        ),
        "schoolAvailability": build_weekly_availability(list(get_availability_slots(school, None))),
    }
