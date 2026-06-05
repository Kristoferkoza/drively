"""Student-related dashboard selectors."""

from django.utils import timezone

from ...models import CourseEnrollment, CourseEnrollmentStatus
from ...permissions import STUDENT_VIEW_PERMISSION_KEYS, has_any_work_permission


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
