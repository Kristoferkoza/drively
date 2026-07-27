"""How many active students an instructor is actually carrying.

``SchoolStaffMembership`` used to store this as ``active_students_count``, a
denormalised column nothing ever incremented: assigning a student did not touch
it, and neither did closing a course. Only the demo seed wrote values into it,
so on demo data the workload board looked right and on a real school every
instructor read 0 - the number that decides who gets the next student.

Counted from the assignments themselves. At the scale of one school's staff
this is a join, not a problem, and a number that cannot drift is worth more
than one that is cheap to read and wrong.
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
