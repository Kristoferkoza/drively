"""Data classification and the single policy that reads it (L26-ABAC-03).

**The tag is not the check.** A resource declares how sensitive it is; one
policy — :func:`can_read_sensitivity` — decides whether a subject may see it.
Splitting the two is the whole point: adding a sensitive field later means
tagging it, not editing a dozen permission gates and hoping none was missed.

This layer sits *inside* the module `view` gate, never instead of it. Tenant
scope decides which school's rows exist at all, the module gate decides whether
the panel section opens, and only then does classification decide whether the
sensitive columns of an already-visible row are readable. It is defence in
depth, not a replacement for either.

The rules come from the ABAC-03 decision of 2026-07-16:

* ``FINANCIAL`` — amounts, settlements, payroll — needs the finances view
  capability. Operational access to a school never implies access to its money.
* ``PERSONAL`` — PKK, medical certificates, document numbers — needs office or
  owner standing, or the view capability of the module the data belongs to.
  There is deliberately no separate ``can_view_personal`` attribute: one more
  flag nobody sets correctly is worse than reusing the ones that already work.
* ``OPERATIONAL`` and ``PUBLIC`` — lesson progress, public profile — add no
  second gate. They are readable to anyone the module gate already let in,
  which is exactly what makes the two sensitive levels meaningful.
"""

from .capabilities import has_capability
from .models.choices import DataSensitivity
from .permissions import get_role_attributes

FINANCE_CAPABILITY = "finances:view"

__all__ = [
    "DataSensitivity",
    "FINANCE_CAPABILITY",
    "can_read_sensitivity",
    "get_model_sensitivity",
    "readable_fields",
]


def can_read_sensitivity(membership, sensitivity, *, module: str | None = None) -> bool:
    """Whether `membership` may read data classified at `sensitivity`.

    ``module`` names the panel module the data belongs to (``"documents"``,
    ``"students"``, …) and only matters for ``PERSONAL``: it is how a member who
    is neither office nor owner can still read the personal data of a module
    they legitimately administer.

    Fails closed. An unknown level, or a missing membership, reads as nothing —
    a classification typo must not silently open data up.
    """
    if membership is None:
        return False

    if sensitivity in (DataSensitivity.PUBLIC, DataSensitivity.OPERATIONAL):
        return True

    if sensitivity == DataSensitivity.FINANCIAL:
        return has_capability(membership, FINANCE_CAPABILITY)

    if sensitivity == DataSensitivity.PERSONAL:
        # Derived from permissions, not read off the ``is_*`` columns: nothing
        # keeps those in step with the permissions they describe, so every
        # membership created since the introducing migration carries False in
        # all four and this rule would never have fired (ABAC-02).
        attributes = get_role_attributes(membership)
        if attributes["is_owner"] or attributes["is_office"]:
            return True
        return bool(module) and has_capability(membership, f"{module}:view")

    return False


def get_model_sensitivity(model_or_instance) -> str:
    """Classification declared on an entity, defaulting to ``OPERATIONAL``.

    Whole-entity tags live as a plain class attribute rather than a column: the
    value is a property of the *type*, identical in every row, so a database
    field would store the same constant a million times and invite it being
    edited per row — which is precisely how a classification stops meaning
    anything.
    """
    return getattr(model_or_instance, "data_sensitivity", DataSensitivity.OPERATIONAL)


def can_export_data(membership, sensitivity, *, module: str | None = None) -> bool:
    """Whether `membership` may export data classified at `sensitivity`.

    Deliberately the same decision as reading it. An export is not a weaker
    right than a screen — it is a stronger one, because the data leaves the
    system and stops being revocable. So the ceiling is exactly the read
    boundary: never export a field the subject could not read on screen.

    It exists as its own name because export sites should say what they are
    asking about, and because the day the two rules diverge, they diverge here
    rather than in a dozen CSV writers.
    """
    return can_read_sensitivity(membership, sensitivity, module=module)


def readable_fields(membership, field_sensitivity, *, module: str | None = None):
    """Names from a ``{field: sensitivity}`` map that `membership` may read.

    This is the mixed-entity half of the decision: a student record is not
    uniformly sensitive, so its *fields* carry the tags and the presenter drops
    the ones this subject cannot read.
    """
    return {
        field
        for field, sensitivity in field_sensitivity.items()
        if can_read_sensitivity(membership, sensitivity, module=module)
    }
