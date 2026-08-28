"""Lesson-related dashboard selectors."""

from datetime import timedelta

from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ...capabilities import permissions_have_capability
from ...models import DrivingLesson, DrivingLessonStatus
from ...permissions import has_work_permission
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
    # own. The narrowing is now unconditional: it used to be skipped for a
    # membership no role described, which after the roles are gone would mean
    # everyone.
    queryset = visible_to(queryset, membership, owner_field="instructor")

    return queryset.order_by("starts_at", "id")[:4]
