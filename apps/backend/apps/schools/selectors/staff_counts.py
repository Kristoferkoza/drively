"""How many active students an instructor is actually carrying.

Counted from the assignments rather than the denormalised column nothing ever incremented, which only the demo seed wrote and which read 0 for every instructor of a real school.
"""

from django.db.models import Count, Q

from ..models import CourseEnrollmentStatus

ACTIVE_STUDENTS_ANNOTATION = "active_students_count"


def with_active_students_count(queryset):
    """Annotate a staff-membership queryset with its active-student count."""
    return queryset.annotate(
        **{
            ACTIVE_STUDENTS_ANNOTATION: Count(
                "assigned_course_enrollments",
                filter=Q(
                    assigned_course_enrollments__status=CourseEnrollmentStatus.ACTIVE,
                    assigned_course_enrollments__closed_at__isnull=True,
                ),
                distinct=True,
            )
        }
    )
