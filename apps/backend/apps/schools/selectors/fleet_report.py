"""What the cars actually did, and which papers are about to expire.

Utilisation counts completed lessons over the last 90 days, service downtime is answered as "how many cars are off the road now" because `SchoolVehicleStatus` keeps no history, and cancellations caused by a car are left out rather than grepped from the free-text `cancellation_reason`.
"""

from datetime import date, timedelta
from functools import partial

from django.db.models import Count, F, Q, Sum
from django.utils import timezone

from ..date_windows import clamp_window_days
from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from .branch_scope import apply_branch_scope
from .lessons import apply_instructor_lesson_scope

DEFAULT_WINDOW_DAYS = 90
MAX_WINDOW_DAYS = 365

# How far ahead a paper counts as "about to expire". A month is enough time to
# book an inspection and short enough that the list stays worth reading.
EXPIRY_HORIZON_DAYS = 30

DOCUMENT_FIELDS = (
    ("inspection", "Przegląd", "inspection_valid_until"),
    ("insurance", "OC", "insurance_valid_until"),
    ("autocasco", "AC", "autocasco_valid_until"),
)

UNMEASURABLE = (
    {
        "metric": "VEHICLE_CANCELLATIONS",
        "label": "Odwołania z powodu niedostępności pojazdu",
        "reason": (
            "DrivingLesson stores cancellation_reason as free text. Matching "
            "words in it would give a number that changes when somebody phrases "
            "a note differently. A structured reason code is a product change, "
            "not an analytics one."
        ),
    },
    {
        "metric": "SERVICE_COST",
        "label": "Koszt serwisu",
        "reason": (
            "There is no cost data on a vehicle. AN-014 anticipates this and "
            "asks for the metric 'po wdrozeniu danych kosztowych'."
        ),
    },
    {
        "metric": "COST_PER_HOUR",
        "label": "Koszt na godzinę jazdy",
        "reason": (
            "The service cost divided by the hours below. The hours are here; "
            "the cost is not, so the ratio cannot be."
        ),
    },
)


def _fleet(membership):
    """The cars ``membership`` reaches that the school still has, i.e. everything not retired.

    Narrowed the way the fleet list is. Not filtered on `is_active`, which `SchoolVehicle.save()` overwrites with `status == ACTIVE`, so filtering on it would hide the car in the garage with a lapsed inspection.
    """

    return apply_branch_scope(
        SchoolVehicle.objects.filter(school=membership.school).exclude(
            status=SchoolVehicleStatus.RETIRED
        ),
        membership,
    )


resolve_window_days = partial(
    clamp_window_days, default=DEFAULT_WINDOW_DAYS, maximum=MAX_WINDOW_DAYS
)


def _hours(seconds) -> float:
    return round((seconds or 0) / 3600, 1)


def _expiring_documents(membership, *, today: date) -> list[dict]:
    """Papers already expired or expiring within the horizon, soonest first.

    Expired ones stay in, because a lapsed inspection is a bigger problem than one expiring next week.
    """

    limit = today + timedelta(days=EXPIRY_HORIZON_DAYS)
    vehicles = _fleet(membership)

    rows = []
    for vehicle in vehicles.select_related("license_category"):
        for code, label, field in DOCUMENT_FIELDS:
            valid_until = getattr(vehicle, field)
            if valid_until is None or valid_until > limit:
                continue
            rows.append(
                {
                    "vehicleUuid": str(vehicle.uuid),
                    "vehicle": f"{vehicle.brand} {vehicle.model}".strip(),
                    "registrationNumber": vehicle.registration_number,
                    "document": code,
                    "documentLabel": label,
                    "validUntil": valid_until,
                    "daysLeft": (valid_until - today).days,
                }
            )
    return sorted(rows, key=lambda row: row["daysLeft"])


def build_fleet_report(membership, *, window_days=DEFAULT_WINDOW_DAYS, today=None) -> dict:
    """The report as ``membership`` reads it: the cars and the lessons within their reach."""

    today = today or timezone.localdate()
    since = today - timedelta(days=window_days)

    driven = apply_instructor_lesson_scope(
        DrivingLesson.objects.filter(
            school=membership.school,
            status=DrivingLessonStatus.COMPLETED,
            starts_at__date__gte=since,
            vehicle__isnull=False,
        ),
        membership,
    )

    by_vehicle = (
        driven.values(
            "vehicle__uuid",
            "vehicle__brand",
            "vehicle__model",
            "vehicle__registration_number",
            "vehicle__status",
            "vehicle__license_category__code",
        )
        .annotate(
            lessons=Count("id"),
            seconds=Sum(F("ends_at") - F("starts_at")),
        )
        .order_by("-seconds")
    )

    vehicles = [
        {
            "vehicleUuid": str(row["vehicle__uuid"]),
            "vehicle": f"{row['vehicle__brand']} {row['vehicle__model']}".strip(),
            "registrationNumber": row["vehicle__registration_number"],
            "status": row["vehicle__status"],
            "category": row["vehicle__license_category__code"] or "",
            "lessonCount": row["lessons"],
            "hours": _hours(row["seconds"].total_seconds() if row["seconds"] is not None else 0),
        }
        for row in by_vehicle
    ]

    by_category: dict[str, dict] = {}
    for vehicle in vehicles:
        bucket = by_category.setdefault(
            vehicle["category"],
            {"category": vehicle["category"], "lessonCount": 0, "hours": 0.0},
        )
        bucket["lessonCount"] += vehicle["lessonCount"]
        bucket["hours"] = round(bucket["hours"] + vehicle["hours"], 1)

    fleet = _fleet(membership)
    counts = fleet.aggregate(
        total=Count("id"),
        active=Count("id", filter=Q(status=SchoolVehicleStatus.ACTIVE)),
        in_service=Count("id", filter=Q(status=SchoolVehicleStatus.SERVICE)),
    )

    # Cars that drove nothing in the window, listed by registration rather than
    # only counted: "three cars did nothing" is a question, "these three did" is
    # something somebody can act on.
    used_uuids = {vehicle["vehicleUuid"] for vehicle in vehicles}
    idle = [
        {
            "vehicleUuid": str(vehicle.uuid),
            "vehicle": f"{vehicle.brand} {vehicle.model}".strip(),
            "registrationNumber": vehicle.registration_number,
            "status": vehicle.status,
        }
        for vehicle in fleet
        if str(vehicle.uuid) not in used_uuids
    ]

    return {
        "windowDays": window_days,
        "windowFrom": since,
        "windowTo": today,
        "vehicleCount": counts["total"] or 0,
        "activeCount": counts["active"] or 0,
        # How many cars are off the road today. Deliberately not called downtime:
        # the product knows the state, never since when.
        "inServiceCount": counts["in_service"] or 0,
        "totalHours": round(sum(vehicle["hours"] for vehicle in vehicles), 1),
        "totalLessonCount": sum(vehicle["lessonCount"] for vehicle in vehicles),
        "vehicles": vehicles,
        "byCategory": sorted(by_category.values(), key=lambda row: -row["hours"]),
        "idleVehicles": idle,
        "expiringDocuments": _expiring_documents(membership, today=today),
        "unmeasurable": [dict(item) for item in UNMEASURABLE],
    }
