"""One reading of "whose numbers" for every analytics surface.

An aggregate still belongs to somebody, and seven copies of a scope decision drift, so the ladder lives here once; two entry points, because analytics rows either name an instructor and a branch or reach both through their enrolment.
"""

from django.db.models import Q

from ..models import DrivingLesson
from .object_scope import visible_to


def visible_enrollments(queryset, membership):
    """Enrolments this membership may count.

    "Theirs" is assignment **or** teaching, the student list's reading, because a receivables bucket links to that list and a count of three may not open a list of five.
    """
    return visible_to(
        queryset,
        membership,
        owner_field="assigned_instructor",
        also_own=Q(
            pk__in=DrivingLesson.objects.filter(instructor=membership).values("enrollment_id")
        ),
    )


def visible_lessons(queryset, membership):
    return visible_to(queryset, membership, owner_field="instructor")


def enrollment_reach(membership):
    """The enrolment ids behind rows that own no scope of their own.

    An exam, a message, an instalment and a payment carry no instructor or branch, and ids rather than a ``Q`` keep each call site to one filter.
    """
    from ..models import CourseEnrollment

    return visible_enrollments(
        CourseEnrollment.objects.filter(school=membership.school),
        membership,
    ).values("id")
