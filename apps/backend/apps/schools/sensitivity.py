"""Data classification and the one policy that reads it: a resource declares its level and
`can_read_sensitivity` decides, inside the module view gate and never instead of it.
FINANCIAL needs the finances view, PERSONAL the module's view, the rest nothing more.
"""

from .capabilities import has_capability
from .models.office_choices import DataSensitivity

FINANCE_CAPABILITY = "finances:view"

__all__ = [
    "FINANCE_CAPABILITY",
    "DataSensitivity",
    "can_read_sensitivity",
    "get_model_sensitivity",
    "readable_fields",
]


def can_read_sensitivity(membership, sensitivity, *, module: str | None = None) -> bool:
    """Whether `membership` may read data classified at `sensitivity`.
    ``module`` matters only for PERSONAL. Fails closed: an unknown level or no membership
    reads as nothing.
    """
    if membership is None:
        return False

    if sensitivity in (DataSensitivity.PUBLIC, DataSensitivity.OPERATIONAL):
        return True

    if sensitivity == DataSensitivity.FINANCIAL:
        return has_capability(membership, FINANCE_CAPABILITY)

    if sensitivity == DataSensitivity.PERSONAL:
        # The module capability is the whole rule; data scope answers which rows, never which columns.
        return bool(module) and has_capability(membership, f"{module}:view")

    return False


def get_model_sensitivity(model_or_instance) -> str:
    """Classification declared on an entity, defaulting to ``OPERATIONAL``.
    A class attribute, not a column: the value belongs to the type, and a column invites
    editing it per row.
    """
    return getattr(model_or_instance, "data_sensitivity", DataSensitivity.OPERATIONAL)


def can_export_data(membership, sensitivity, *, module: str | None = None) -> bool:
    """Whether `membership` may export data classified at `sensitivity`.
    Exactly the read boundary, since exported data stops being revocable; its own name so
    the day the two rules diverge, they diverge here.
    """
    return can_read_sensitivity(membership, sensitivity, module=module)


def readable_fields(membership, field_sensitivity, *, module: str | None = None):
    """Names from a ``{field: sensitivity}`` map that `membership` may read, for records whose
    fields differ in sensitivity.
    """
    return {
        field
        for field, sensitivity in field_sensitivity.items()
        if can_read_sensitivity(membership, sensitivity, module=module)
    }
