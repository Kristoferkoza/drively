"""One reading of "whose numbers" for every analytics surface.

The reports aggregate; the aggregate still belongs to somebody. A member scoped
to a branch reads their branches' numbers and a member scoped to their own rows
reads theirs, the same ladder the lists have followed for a while. Seven
surfaces asked the same question and none of them asked it, so revenue and
receivables for the whole school were one report away from a member the
managerial report already refuses.

The rule lives here rather than seven times over, because seven copies of a
scope decision drift, and the one that drifts is the one nobody reads.

Two entry points, because the analytics models come in two shapes: rows that
name an instructor and a branch themselves, and rows that reach both through the
enrolment they belong to.
"""

from django.db.models import Q

from ..models import DrivingLesson
from .object_scope import visible_to


def visible_enrollments(queryset, membership):
    """Enrolments this membership may count.

    "Theirs" is assignment **or** teaching, the same reading the student list
    uses. It has to be the same one: a receivables bucket links to that list, and
    a bucket reading three that opens a list of five is the defect the report's
    own docstring promises not to have. An instructor standing in for a
    colleague drives those learners and already reaches their cards.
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

    An exam, a chat message, an instalment and a payment all belong to somebody
    through their enrolment, and none of them carries an instructor or a branch
    to filter on directly. Returning ids rather than a ``Q`` keeps the call
    sites reading as one filter each.
    """
    from ..models import CourseEnrollment

    return visible_enrollments(
        CourseEnrollment.objects.filter(school=membership.school),
        membership,
    ).values("id")
