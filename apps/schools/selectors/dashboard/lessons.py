"""Lesson-related dashboard selectors."""

from django.utils import timezone

from ...models import DrivingLesson, DrivingLessonStatus
from ...permissions import (
    LESSON_VIEW_PERMISSION_KEYS,
    has_any_work_permission,
    has_work_permission,
)
from ..lessons import get_driving_lesson_queryset


def can_view_dashboard_lessons(permissions):
    return has_any_work_permission(permissions, LESSON_VIEW_PERMISSION_KEYS)


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    if has_work_permission(permissions, "canTeachLessons") and not has_any_work_permission(
        permissions,
        ("canViewLessons", "canManageLessons"),
    ):
        queryset = queryset.filter(instructor=membership)

    return queryset.order_by("starts_at", "id")[:4]
