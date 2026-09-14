"""Branch-scope narrowing for school-scoped querysets.

The branch primitive the object-scope engine beside it builds on, and it sits *inside* tenant scope: callers filter by school first.
"""

from uuid import UUID

from django.db.models import Q
from rest_framework.exceptions import ValidationError

from ..models.choices import SchoolStaffDataScope


def apply_branch_scope(queryset, membership):
    """Narrow a (already school-scoped) queryset to ``membership``'s branches.

    Only ``BRANCHES`` narrows, a row with an owner takes ``apply_branch_scope_or_own`` instead, and an empty branch set is "none" rather than "all".
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(branch_id__in=branch_ids)


def apply_branch_scope_or_own(queryset, membership, *, owner_field):
    """``apply_branch_scope`` for rows that also have an owner.

    Both halves, because the branch half alone answered a lecturer 404 on the class they teach and would put ``BRANCHES`` below ``OWN``.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    # One filter with an OR rather than the union of two querysets: a union
    # over a joined queryset can repeat a row, and callers count what they
    # return. Both sides read local columns, so this adds no join either.
    return queryset.filter(Q(branch_id__in=branch_ids) | Q(**{owner_field: membership}))


def apply_branch_scope_or_unfiled(queryset, membership, *, branch_field="branch"):
    """``apply_branch_scope`` for rows that may have no branch at all.

    A row nobody could file (a public inquiry, a learner's own order) is the whole school's rather than guessed into the default branch, so the empty branch widens here where the neighbours close it. ``branch_field`` reaches a branch held by a related row, such as the order a balance came from.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(
        Q(**{f"{branch_field}__in": branch_ids}) | Q(**{f"{branch_field}__isnull": True})
    )


def within_branch_scope(membership, record) -> bool:
    """The single-row half of ``apply_branch_scope``, for one object in memory.

    A record with no branch is outside every narrowed scope, and this answers the branch question only: an owned record has its second half asked by the caller.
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

    A narrowing filter only, applied on top of an already scoped queryset, and a malformed value is rejected rather than ignored: an unfiltered list is the one outcome a scoping filter must never produce.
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
