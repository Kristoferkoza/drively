"""Student-related dashboard selectors."""

from django.db.models import F
from django.utils import timezone

from ...capabilities import has_any_capability, has_capability, permissions_have_capability
from ...models import CourseEnrollment, CourseEnrollmentStatus
from ...permissions import has_work_permission
from ..students import get_school_waiting_instructor_enrollments


def get_school_dashboard_students(school, permissions):
    if not permissions_have_capability(permissions, "students:view"):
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


# Dashboard tiles show a preview list capped at DASHBOARD_PREVIEW_LIMIT plus a
# KPI that must be the *true* size of the same population — counting len() of the
# capped list stalls the number exactly when it matters (AN-02). Preview and
# count therefore share one gated base queryset so they can never drift.
DASHBOARD_PREVIEW_LIMIT = 6


def _waiting_for_instructor_base(membership):
    if not (
        has_capability(membership, "students:view")
        and has_capability(membership, "students:manage")
    ):
        return CourseEnrollment.objects.none()

    return get_school_waiting_instructor_enrollments(membership)


def get_students_waiting_for_instructor(membership):
    return _waiting_for_instructor_base(membership)[:DASHBOARD_PREVIEW_LIMIT]


def get_students_waiting_for_instructor_count(membership):
    return _waiting_for_instructor_base(membership).count()


def get_enrollments_without_first_lesson(membership):
    if not (
        has_capability(membership, "students:view")
        and has_capability(membership, "lessons:view")
        and has_any_capability(membership, ("lessons:manage", "students:manage"))
    ):
        return CourseEnrollment.objects.none()

    return CourseEnrollment.objects.filter(
        school=membership.school,
        status=CourseEnrollmentStatus.ACTIVE,
        assigned_instructor__isnull=False,
        last_lesson_at__isnull=True,
        next_lesson_at__isnull=True,
    )


def get_students_without_first_lesson(membership):
    return (
        get_enrollments_without_first_lesson(membership)
        .select_related("user", "assigned_instructor", "assigned_instructor__user")
        .order_by(
            F("assigned_instructor_at").asc(nulls_last=True),
            "started_at",
            "created_at",
            "user__last_name",
            "user__first_name",
            "id",
        )[:DASHBOARD_PREVIEW_LIMIT]
    )


def get_students_without_first_lesson_count(membership):
    return get_enrollments_without_first_lesson(membership).count()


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
