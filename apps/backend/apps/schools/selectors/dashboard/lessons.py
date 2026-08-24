"""Lesson-related dashboard selectors."""

from datetime import timedelta

from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ...capabilities import permissions_have_capability
from ...models import DrivingLesson, DrivingLessonStatus
from ...permissions import get_role_attributes, has_work_permission
from ..lessons import get_driving_lesson_queryset
from ..object_scope import visible_to


def can_view_dashboard_lessons(permissions):
    return permissions_have_capability(permissions, "lessons:view")


def get_instructor_today_lessons(membership):
    permissions = membership.permissions or {}
    if not has_work_permission(permissions, "canTeachLessons"):
        return DrivingLesson.objects.none()

    start, end = get_local_day_bounds(timezone.localdate())
    return (
        get_driving_lesson_queryset()
        .filter(
            school=membership.school,
            instructor=membership,
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gte=start,
            starts_at__lt=end,
        )
        .order_by("starts_at", "id")[:6]
    )


def get_instructor_pending_lesson_completions(membership):
    permissions = membership.permissions or {}
    if not has_work_permission(permissions, "canTeachLessons"):
        return DrivingLesson.objects.none()

    today_start, _ = get_local_day_bounds(timezone.localdate())
    return (
        get_driving_lesson_queryset()
        .filter(
            school=membership.school,
            instructor=membership,
            status=DrivingLessonStatus.SCHEDULED,
            ends_at__lt=today_start,
        )
        .order_by("starts_at", "id")[:6]
    )


def get_school_tomorrow_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    start, end = get_local_day_bounds(timezone.localdate() + timedelta(days=1))
    # QA-DESIGN-029: found alongside `get_school_dashboard_lessons` while
    # fixing it, same shape (no row-level scope at all, so every instructor
    # got tomorrow's whole-team schedule with student contact details).
    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at__gte=start,
        starts_at__lt=end,
    )
    # A membership the role vocabulary does not describe at all (a hand-built
    # permission set whose only relevant key is the `lessons:view` gate above)
    # keeps the school-wide reach that key has always meant, same idiom as
    # `apply_student_scope`: fail-closed belongs where a role exists and its
    # scope is empty, not where there is no role to scope.
    if any(get_role_attributes(membership).values()):
        queryset = visible_to(queryset, membership, owner_field="instructor")
    return queryset.order_by("starts_at", "id")[:6]


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    # QA-DESIGN-029: `canViewLessons` is part of the standard instructor
    # preset (permissions.py's INSTRUCTOR_WORK_PERMISSIONS), so gating the
    # narrowing on its absence never triggered for a plain instructor and
    # this leaked the whole team's upcoming lessons, contact details
    # included. Same object-scope engine `apply_instructor_lesson_scope`
    # already puts on the lessons list (QA-SEC-002): owner/manager see
    # everything, office sees their branches, an instructor sees only their
    # own. Same fail-open-on-no-role idiom as `get_school_tomorrow_lessons`
    # above and `apply_student_scope`.
    if any(get_role_attributes(membership).values()):
        queryset = visible_to(queryset, membership, owner_field="instructor")

    return queryset.order_by("starts_at", "id")[:4]
