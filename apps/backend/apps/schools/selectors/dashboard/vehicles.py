"""Vehicle-related dashboard selectors."""

from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone

from ...models import SchoolVehicleStatus
from ..fleet_report import EXPIRY_HORIZON_DAYS
from ..vehicles import MISSING_VEHICLE_DOCUMENT_TITLES, VEHICLE_DOCUMENTS, count_scoped_fleet
from .tile_gate import dashboard_tile


def _documents_due_q():
    """A car of the fleet with a paper lapsed or lapsing within the fleet report's horizon, or a required date missing."""
    limit = timezone.localdate() + timedelta(days=EXPIRY_HORIZON_DAYS)
    due = Q()
    for code, _label, field, _title in VEHICLE_DOCUMENTS:
        due |= Q(**{f"{field}__lte": limit})
        if code in MISSING_VEHICLE_DOCUMENT_TITLES:
            due |= Q(**{f"{field}__isnull": True})
    return due & ~Q(status=SchoolVehicleStatus.RETIRED)


@dashboard_tile(
    "vehicles:view",
    empty={
        "allCount": 0,
        "availableCount": 0,
        "inServiceCount": 0,
        "retiredCount": 0,
        "documentsDueCount": 0,
    },
)
def get_school_dashboard_vehicles(membership):
    # The same count as the fleet report, so the hub tile and analytics agree.
    counts = count_scoped_fleet(membership, documents_due=Count("id", filter=_documents_due_q()))
    return {
        "allCount": counts["total"],
        "availableCount": counts["active"],
        "inServiceCount": counts["in_service"],
        "retiredCount": counts["retired"],
        "documentsDueCount": counts["documents_due"],
    }
