"""Lesson-related dashboard selectors."""

from datetime import timedelta

from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ...capabilities import permissions_have_capability
from ...models import DrivingLesson, DrivingLessonStatus
from ...permissions import has_work_permission
from ..lessons import awaiting_settlement_q, get_driving_lesson_queryset, remaining_today_q
from ..object_scope import visible_to


def can_view_dashboard_lessons(permissions):
    return permissions_have_capability(permissions, "lessons:view")


def get_instructor_today_lessons(membership, now=None):
    permissions = membership.permissions or {}
    if not has_work_permission(permissions, "canTeachLessons"):
        return DrivingLesson.objects.none()

    now = now or timezone.now()
    return (
        get_driving_lesson_queryset()
        .filter(
            # A lesson that has ended moves to the settlement group, not both.
            remaining_today_q(now),
            school=membership.school,
            instructor=membership,
            status=DrivingLessonStatus.SCHEDULED,
        )
        .order_by("starts_at", "id")
    )


def get_instructor_pending_lesson_completions(membership, now=None):
    permissions = membership.permissions or {}
    if not has_work_permission(permissions, "canTeachLessons"):
        return DrivingLesson.objects.none()

    return (
        get_driving_lesson_queryset()
        .filter(
            awaiting_settlement_q(now),
            school=membership.school,
            instructor=membership,
        )
        .order_by("starts_at", "id")
    )


def get_school_pending_lesson_completions(membership, now=None):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        awaiting_settlement_q(now), school=membership.school
    )
    # The "Jazdy do potwierdzenia" list's scope: the owner sees the school's, an
    # instructor their own, so Operations and the tile agree with that list.
    return visible_to(queryset, membership, owner_field="instructor").order_by("starts_at", "id")


def get_school_tomorrow_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    start, end = get_local_day_bounds(timezone.localdate() + timedelta(days=1))
    # found alongside `get_school_dashboard_lessons` while
    # fixing it, same shape (no row-level scope at all, so every instructor
    # got tomorrow's whole-team schedule with student contact details).
    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at__gte=start,
        starts_at__lt=end,
    )
    queryset = visible_to(queryset, membership, owner_field="instructor")
    return queryset.order_by("starts_at", "id")


def get_school_today_lessons(membership, now=None):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        remaining_today_q(now or timezone.now()),
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
    )
    # The lessons overview's "today": the tile states the number that page states.
    return visible_to(queryset, membership, owner_field="instructor")


def get_school_dashboard_lessons(membership):
    permissions = membership.permissions or {}
    if not can_view_dashboard_lessons(permissions):
        return DrivingLesson.objects.none()

    queryset = get_driving_lesson_queryset().filter(
        school=membership.school,
        status=DrivingLessonStatus.SCHEDULED,
        ends_at__gte=timezone.now(),
    )
    # The same engine the lessons list uses, applied unconditionally: gating
    # the narrowing on a key the instructor preset holds never triggered, and
    # this tile handed out the whole team's lessons with their contact details.
    queryset = visible_to(queryset, membership, owner_field="instructor")

    return queryset.order_by("starts_at", "id")
