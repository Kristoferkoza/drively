"""Vehicle-related dashboard selectors."""

from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from ...capabilities import permissions_have_capability
from ..fleet_report import EXPIRY_HORIZON_DAYS
from ..vehicles import (
    MISSING_VEHICLE_DOCUMENT_TITLES,
    VEHICLE_DOCUMENTS,
    count_scoped_fleet,
    get_scoped_fleet,
)


def _count_documents_due(membership) -> int:
    """Cars with a paper lapsed or lapsing within the fleet report's horizon, or a required date missing."""
    limit = timezone.localdate() + timedelta(days=EXPIRY_HORIZON_DAYS)
    due = Q()
    for code, _label, field, _title in VEHICLE_DOCUMENTS:
        due |= Q(**{f"{field}__lte": limit})
        if code in MISSING_VEHICLE_DOCUMENT_TITLES:
            due |= Q(**{f"{field}__isnull": True})
    return get_scoped_fleet(membership).filter(due).count()


def get_school_dashboard_vehicles(membership, permissions):
    if not permissions_have_capability(permissions, "vehicles:view"):
        return {
            "allCount": 0,
            "availableCount": 0,
            "inServiceCount": 0,
            "retiredCount": 0,
            "documentsDueCount": 0,
        }

    # The same count as the fleet report, so the hub tile and analytics agree.
    counts = count_scoped_fleet(membership)
    return {
        "allCount": counts["total"],
        "availableCount": counts["active"],
        "inServiceCount": counts["in_service"],
        "retiredCount": counts["retired"],
        "documentsDueCount": _count_documents_due(membership),
    }
