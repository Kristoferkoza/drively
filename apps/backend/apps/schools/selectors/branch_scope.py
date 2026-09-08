"""Branch-scope narrowing for school-scoped querysets (IDENT-02).

Sits *inside* tenant scope: callers must already have filtered by the
membership's school before narrowing by branch. The general object-scope engine
(own / assigned_instructor / branch) that consumes this lives in ABAC-02; this
is the branch primitive it builds on.
"""

from uuid import UUID

from django.db.models import Q
from rest_framework.exceptions import ValidationError

from ..models.choices import SchoolStaffDataScope


def apply_branch_scope(queryset, membership):
    """Narrow a (already school-scoped) queryset to ``membership``'s branches.

    Only ``data_scope == BRANCHES`` narrows. That is the one scope that means
    "these branches"; ``SCHOOL`` reaches everything and ``OWN`` is about rows
    that have an owner, which the resources this primitive guards (vehicles)
    do not have, so narrowing them by it would take away access without
    protecting anything. A resource that does have an owner takes
    ``apply_branch_scope_or_own`` instead, so that its scope reads the ladder
    in full rather than only its branch half (QA-42).

    A membership scoped to branches with no branches assigned therefore matches
    nothing: an empty branch set is "none", never "all". School-wide access is
    its own scope rather than an empty list read generously.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(branch_id__in=branch_ids)


def apply_branch_scope_or_own(queryset, membership, *, owner_field):
    """``apply_branch_scope`` for rows that also have an owner (QA-42).

    The scope ladder says a ``BRANCHES`` membership reaches its branches' rows
    **or** its own, and a resource with an owner has to honour both halves.
    Theory classes are the case that named this: a class takes its branch from
    the office planning it, so a school-wide planner routinely names a lecturer
    from another branch, and the branch half alone left that lecturer with a
    404 on the attendance sheet of their own class. Narrowing by branch only
    would also put ``BRANCHES`` *below* ``OWN``, which inverts the cascade.

    Shares ``apply_branch_scope``'s reading of an empty branch set: it adds
    nothing, so such a membership is left with its own rows and no others.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    # One filter with an OR rather than the union of two querysets: a union
    # over a joined queryset can repeat a row, and callers count what they
    # return. Both sides read local columns, so this adds no join either.
    return queryset.filter(Q(branch_id__in=branch_ids) | Q(**{owner_field: membership}))


def apply_branch_scope_or_unfiled(queryset, membership):
    """``apply_branch_scope`` for rows that may have no branch at all (QA-28).

    Office tasks, learner inquiries and service orders got a branch column on
    the owner's ruling of 2026-09-05, so a member scoped to branches stops
    reading the whole school's. The same ruling says what an empty branch
    means: a row nobody could file (an inquiry from the public form, an order
    a learner placed) is visible to the whole school, never filed in the
    default branch by guesswork. So the empty branch widens here where
    ``apply_branch_scope`` and ``within_branch_scope`` close it: those guard
    vehicles and classes, which always have a branch, and there an empty one
    is a misfiled row rather than a school-wide one.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(Q(branch_id__in=branch_ids) | Q(branch__isnull=True))


def within_branch_scope(membership, record) -> bool:
    """The single-row half of ``apply_branch_scope``, for one object in memory.

    A record with no branch is outside every narrowed scope, the same way an
    empty branch assignment matches nothing above: these callers decide who
    reads a learner's name, so a row nobody filed in a branch reaches only the
    people who can see the whole school.

    Branch only, deliberately: this answers "is this record in my branches",
    and a caller guarding a record that also has an owner asks the second half
    itself, the way ``apply_branch_scope_or_own`` does for querysets.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return True
    if record.branch_id is None:
        return False
    # `.all()` rather than `.values_list()`: callers loop over many memberships
    # and prefetch `branches` to pay for them once, and `values_list` issues its
    # own query every time, quietly walking past that prefetch.
    return any(branch.id == record.branch_id for branch in membership.branches.all())


def get_requested_branch_uuid(request):
    """Read ``?branch=<uuid>`` from a list request, or ``None`` when absent.

    This is what the branch detail screen asks lists for (AUD-03), and it is a
    *narrowing* filter, never a widening one: callers apply it on top of a
    queryset that is already scoped to their school and to their own branch
    scope, so a uuid belonging to another school matches nothing instead of
    reaching across the tenant boundary.

    A malformed value is rejected rather than ignored. Silently returning the
    unfiltered list would hand a caller more rows than they asked for, which is
    the one outcome a scoping filter must never produce.
    """
    raw = (request.query_params.get("branch") or "").strip()
    if not raw:
        return None
    try:
        return UUID(raw)
    except ValueError:
        raise ValidationError(
            {"branch": "Podaj poprawny identyfikator oddziału."},
        ) from None
