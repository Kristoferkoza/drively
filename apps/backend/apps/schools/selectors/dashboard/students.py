"""Student-related dashboard selectors."""

from django.db.models import F
from django.utils import timezone

from ...models import CourseEnrollment, CourseEnrollmentStatus
from ...permissions import (
    LESSON_VIEW_PERMISSION_KEYS,
    STUDENT_VIEW_PERMISSION_KEYS,
    has_any_work_permission,
    has_work_permission,
)
from ..students import get_school_waiting_instructor_enrollments


def get_school_dashboard_students(school, permissions):
    if not has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS):
        return {
            "activeStudents": 0,
            "newStudentsThisMonth": 0,
            "unassignedActiveStudents": 0,
        }

    today = timezone.localdate()
    month_start = today.replace(day=1)
    active_courses = CourseEnrollment.objects.filter(
        school=school,
        status=CourseEnrollmentStatus.ACTIVE,
    )
    return {
        "activeStudents": active_courses.count(),
        "newStudentsThisMonth": active_courses.filter(
            started_at__gte=month_start,
        ).count(),
        "unassignedActiveStudents": active_courses.filter(
            instructor_name="",
        ).count(),
    }


def get_students_waiting_for_instructor(membership):
    permissions = membership.permissions or {}
    if not (
        has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS)
        and has_work_permission(permissions, "canManageStudents")
    ):
        return CourseEnrollment.objects.none()

    return get_school_waiting_instructor_enrollments(membership.school)[:6]


def get_students_without_first_lesson(membership):
    permissions = membership.permissions or {}
    if not (
        has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS)
        and has_any_work_permission(permissions, LESSON_VIEW_PERMISSION_KEYS)
        and has_any_work_permission(
            permissions,
            ("canManageLessons", "canManageStudents"),
        )
    ):
        return CourseEnrollment.objects.none()

    return (
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor__isnull=False,
            last_lesson_at__isnull=True,
            next_lesson_at__isnull=True,
        )
        .select_related("user", "assigned_instructor", "assigned_instructor__user")
        .order_by(
            F("assigned_instructor_at").asc(nulls_last=True),
            "started_at",
            "created_at",
            "user__last_name",
            "user__first_name",
            "id",
        )[:6]
    )


def get_instructor_dashboard_students(membership):
    permissions = membership.permissions or {}
    if not has_work_permission(permissions, "canTeachLessons"):
        return CourseEnrollment.objects.none()

    return (
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor=membership,
        )
        .select_related("user", "assigned_instructor", "assigned_instructor__user")
        .order_by(
            F("next_lesson_at").asc(nulls_last=True),
            "user__last_name",
            "user__first_name",
            "user__email",
            "id",
        )[:6]
    )
