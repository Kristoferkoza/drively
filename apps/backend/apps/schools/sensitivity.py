"""The policy for data classified by sensitivity: FINANCIAL needs the finances view, PERSONAL
the module's view, the rest nothing more. Callers name the level they read; a model's
``data_sensitivity`` attribute describes it and gates nothing by itself.
"""

from .capabilities import has_capability
from .models import DataSensitivity

FINANCE_CAPABILITY = "finances:view"

__all__ = [
    "FINANCE_CAPABILITY",
    "DataSensitivity",
    "can_export_data",
    "can_read_sensitivity",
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


def can_export_data(membership, sensitivity, *, module: str | None = None) -> bool:
    """Whether `membership` may export data classified at `sensitivity`.
    Exactly the read boundary, since exported data stops being revocable; its own name so
    the day the two rules diverge, they diverge here.
    """
    return can_read_sensitivity(membership, sensitivity, module=module)
