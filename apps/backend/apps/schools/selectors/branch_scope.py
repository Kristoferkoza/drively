"""Branch-scope narrowing for school-scoped querysets (IDENT-02).

Sits *inside* tenant scope: callers must already have filtered by the
membership's school before narrowing by branch. The general object-scope engine
(own / assigned_instructor / branch) that consumes this lives in ABAC-02; this
is the branch primitive it builds on.
"""


def apply_branch_scope(queryset, membership):
    """Narrow a (already school-scoped) queryset to ``membership``'s branches.

    ``all_branches=True`` → the whole school (no-op). Otherwise only rows whose
    ``branch`` is one of the membership's assigned branches. A membership with
    ``all_branches=False`` and no branches therefore matches nothing
    (fail-closed) — exactly what the explicit ``all_branches`` marker means:
    an empty branch set is "none", never "all".
    """
    if membership.all_branches:
        return queryset
    branch_ids = list(membership.branches.values_list("id", flat=True))
    return queryset.filter(branch_id__in=branch_ids)
