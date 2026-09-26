"""How many active students an instructor is actually carrying.

The student list's definition: learners assigned for good, and those the instructor drives with as a stand-in. Counted from the rows, never from a stored column.
"""

from django.db.models import Count, IntegerField, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce

from ..models import CourseEnrollment, CourseEnrollmentStatus, DrivingLesson

ACTIVE_STUDENTS_ANNOTATION = "active_students_count"


def taught_students_q(instructor):
    """Enrollments ``instructor`` has a lesson with, stand-in or not; ``instructor`` may be an outer reference."""
    return Q(pk__in=DrivingLesson.objects.filter(instructor=instructor).values("enrollment_id"))


def with_active_students_count(queryset):
    """Annotate a staff-membership queryset with its active-student count."""
    students = (
        CourseEnrollment.objects.filter(
            Q(assigned_instructor=OuterRef("pk")) | taught_students_q(OuterRef(OuterRef("pk"))),
            school=OuterRef("school"),
            status=CourseEnrollmentStatus.ACTIVE,
            closed_at__isnull=True,
        )
        .order_by()
        .values("school")
        .annotate(total=Count("pk"))
        .values("total")
    )
    return queryset.annotate(
        **{ACTIVE_STUDENTS_ANNOTATION: Coalesce(Subquery(students, output_field=IntegerField()), 0)}
    )
