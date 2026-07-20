"""Lesson-related dashboard selectors."""

from datetime import datetime, time, timedelta

from django.utils import timezone

from ...capabilities import permissions_have_capability
from ...models import DrivingLesson, DrivingLessonStatus
from ...permissions import has_any_work_permission, has_work_permission
from ..lessons import get_driving_lesson_queryset


def can_view_dashboard_lessons(permissions):
    return permissions_have_capability(permissions, "lessons:view")


def get_local_day_bounds(day):
    return (
        timezone.make_aware(datetime.combine(day, time.min)),
        timezone.make_aware(datetime.combine(day, time.max)),
    )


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
            starts_at__lte=end,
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
    return (
        get_driving_lesson_queryset()
        .filter(
            school=membership.school,
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gte=start,
            starts_at__lte=end,
        )
        .order_by("starts_at", "id")[:6]
    )


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    # Object-scope narrowing (teach-only sees own lessons): stays on raw keys —
    # this is own/assigned scope, migrated with the object-scope engine in ABAC-02.
    if has_work_permission(permissions, "canTeachLessons") and not has_any_work_permission(
        permissions,
        ("canViewLessons", "canManageLessons"),
    ):
        queryset = queryset.filter(instructor=membership)

    return queryset.order_by("starts_at", "id")[:4]
