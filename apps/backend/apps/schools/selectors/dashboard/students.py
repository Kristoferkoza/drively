"""Student-related dashboard selectors."""

from django.db.models import F
from django.utils import timezone

from ...capabilities import can_manage_student_assignments, has_any_capability, has_capability
from ...models import CourseEnrollment, CourseEnrollmentStatus
from ...permissions import has_work_permission
from ..students import apply_student_scope, get_school_waiting_instructor_enrollments


def get_school_dashboard_students(membership):
    """The tile's numbers, narrowed the same way the module it links to is.

    QA-DESIGN-027: this used to count every active enrollment in the school
    regardless of who was asking, so an instructor's own tile named 91
    students and the roster one click away named 3. ``apply_student_scope``
    is the one ladder every reader of this list already climbs (KUR-01); an
    owner or manager keeps the school-wide count, an instructor gets their
    own, and the two screens finally agree.
    """
    if not has_capability(membership, "students:view"):
        return {
            "activeStudents": 0,
            "newStudentsThisMonth": 0,
            "unassignedActiveStudents": 0,
        }

    today = timezone.localdate()
    month_start = today.replace(day=1)
    active_courses = apply_student_scope(
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
        ),
        membership,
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
# KPI that must be the *true* size of the same population, counting len() of the
# capped list stalls the number exactly when it matters (AN-02). Preview and
# count therefore share one gated base queryset so they can never drift.
DASHBOARD_PREVIEW_LIMIT = 6


def _waiting_for_instructor_base(membership):
    if not can_manage_student_assignments(membership):
        return CourseEnrollment.objects.none()

    return get_school_waiting_instructor_enrollments(membership)


def get_students_waiting_for_instructor(membership):
    return _waiting_for_instructor_base(membership)[:DASHBOARD_PREVIEW_LIMIT]


def get_students_waiting_for_instructor_count(membership):
    return _waiting_for_instructor_base(membership).count()


def get_enrollments_without_first_lesson(membership):
    # QA-SEC-011: this used to filter only by school, so an office member
    # scoped to one branch saw contact data for students assigned to
    # instructors from the school's other branches. ``apply_student_scope`` is
    # the same narrowing ``get_students_waiting_for_instructor`` in this
    # module already applies.
    if not (
        has_capability(membership, "students:view")
        and has_capability(membership, "lessons:view")
        and has_any_capability(membership, ("lessons:manage", "students:manage"))
    ):
        return CourseEnrollment.objects.none()

    return apply_student_scope(
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor__isnull=False,
            last_lesson_at__isnull=True,
            next_lesson_at__isnull=True,
        ),
        membership,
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
