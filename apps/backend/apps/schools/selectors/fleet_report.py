"""What the cars actually did, and which papers are about to expire (AN-014).

Slice 7/8 of `L26-AN-10`. Four of the eight things AN-014 asks for are
measurable from rows the product already keeps, and four are not - one because
the spec itself defers it, three because the data to answer them was never
recorded.

| AN-014 asks for | Here |
|---|---|
| **godziny wykorzystania pojazdu** | yes, from completed lessons |
| **liczba jazd** | yes |
| **wygasajace dokumenty** | yes, three dates per car |
| **wykorzystanie wg kategorii** | yes |
| przestoje serwisowe | **partly**: how many cars are off the road now, not for how long |
| odwolania z niedostepnosci pojazdu | **no**: see below |
| koszt serwisu | **no**, and AN-014 says so itself: *"po wdrozeniu danych kosztowych"* |
| koszt na godzine jazdy | **no**, it is the one above divided by the hours |

**Why cancellations caused by a car cannot be counted.** `DrivingLesson`
records `cancellation_reason` as free text. Matching words in it would produce a
number that moves when somebody phrases a note differently, and a fleet report
whose worst figure depends on spelling is worse than one that admits the gap. A
structured reason code is a product change, not an analytics one.

**Why service downtime is only half-answered.** `SchoolVehicleStatus.SERVICE` is
a current state with no history behind it: the product knows a car is off the
road, never since when or how often. Counting the cars in service today is
honest and useful; calling it "przestoje" in hours would not be.

**Utilisation counts completed lessons only.** A scheduled lesson is an
intention and a cancelled one is an hour the car did not work, so neither
belongs in "how much did this car actually drive". The window is the last 90
days, because a fleet question is about the season, not about the lifetime of a
car the school may have bought used.
"""

from datetime import date, timedelta

from django.db.models import Count, F, Q, Sum
from django.utils import timezone

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)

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


def _fleet(school):
    """The cars the school still has, i.e. everything not retired.

    Deliberately **not** filtered on `is_active`. That field looks like an
    independent flag and is not: `SchoolVehicle.save()` overwrites it with
    `status == ACTIVE` on every write. Filtering on it would have made
    `inServiceCount` permanently zero and, worse, hidden a car sitting in the
    garage with a lapsed inspection - which is precisely the row this report
    exists to surface.
    """

    return SchoolVehicle.objects.filter(school=school).exclude(status=SchoolVehicleStatus.RETIRED)


def resolve_window_days(raw_value) -> int:
    try:
        days = int(raw_value)
    except (TypeError, ValueError):
        return DEFAULT_WINDOW_DAYS
    return max(1, min(days, MAX_WINDOW_DAYS))


def _hours(seconds) -> float:
    return round((seconds or 0) / 3600, 1)


def _expiring_documents(school, *, today: date) -> list[dict]:
    """Papers already expired or expiring within the horizon, soonest first.

    Expired ones are included rather than filtered out: a car whose inspection
    lapsed last week is a bigger problem than one expiring next week, and a list
    that only looks forward would drop it exactly when it starts to matter.
    """

    limit = today + timedelta(days=EXPIRY_HORIZON_DAYS)
    vehicles = _fleet(school)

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


def build_fleet_report(school, *, window_days=DEFAULT_WINDOW_DAYS, today=None) -> dict:
    today = today or timezone.localdate()
    since = today - timedelta(days=window_days)

    driven = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.COMPLETED,
        starts_at__date__gte=since,
        vehicle__isnull=False,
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

    fleet = _fleet(school)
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
        "expiringDocuments": _expiring_documents(school, today=today),
        "unmeasurable": [dict(item) for item in UNMEASURABLE],
    }
