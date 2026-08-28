"""Branch-scope narrowing for school-scoped querysets (IDENT-02).

Sits *inside* tenant scope: callers must already have filtered by the
membership's school before narrowing by branch. The general object-scope engine
(own / assigned_instructor / branch) that consumes this lives in ABAC-02; this
is the branch primitive it builds on.
"""

from uuid import UUID

from rest_framework.exceptions import ValidationError

from ..models.choices import SchoolStaffDataScope


def apply_branch_scope(queryset, membership):
    """Narrow a (already school-scoped) queryset to ``membership``'s branches.

    Only ``data_scope == BRANCHES`` narrows. That is the one scope that means
    "these branches"; ``SCHOOL`` reaches everything and ``OWN`` is about rows
    that have an owner, which the resources this primitive guards (vehicles,
    theory classes) do not have, so narrowing them by it would take away access
    without protecting anything.

    A membership scoped to branches with no branches assigned therefore matches
    nothing: an empty branch set is "none", never "all". School-wide access is
    its own scope rather than an empty list read generously.
    """
    if membership.data_scope != SchoolStaffDataScope.BRANCHES:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(branch_id__in=branch_ids)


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
