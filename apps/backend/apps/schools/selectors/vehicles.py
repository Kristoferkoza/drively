from django.db.models import Case, Count, IntegerField, Q, Value, When
from django.utils import timezone

from apps.common.search import filter_by_words

from ..models import DrivingLessonStatus, SchoolVehicle, SchoolVehicleStatus
from .branch_scope import apply_branch_scope
from .lessons import with_lesson_status_counts


def get_school_vehicle_queryset(school):
    # Cars on the road first, then the garage; a retired car would otherwise sit among them.
    status_rank = Case(
        When(status=SchoolVehicleStatus.ACTIVE, then=Value(0)),
        When(status=SchoolVehicleStatus.SERVICE, then=Value(1)),
        default=Value(2),
        output_field=IntegerField(),
    )
    return with_lesson_status_counts(
        SchoolVehicle.objects.filter(school=school).select_related("license_category"),
        DrivingLessonStatus.SCHEDULED,
        DrivingLessonStatus.COMPLETED,
    ).order_by(status_rank, "license_category__display_order", "brand", "model")


def exclude_vehicles_with_expired_documents(queryset):
    """Drop a vehicle whose mandatory inspection or OC insurance has lapsed.

    Both callers book without showing a vehicle picker, so there is nowhere to put a warning, and a null date means the school never tracked it rather than that it lapsed.
    """
    today = timezone.localdate()
    return queryset.exclude(
        Q(inspection_valid_until__lt=today) | Q(insurance_valid_until__lt=today)
    )


# (code, fleet report label, field, inbox title): the papers a car carries.
VEHICLE_DOCUMENTS = (
    ("inspection", "Przegląd", "inspection_valid_until", "Kończy się ważność przeglądu"),
    ("insurance", "OC", "insurance_valid_until", "Kończy się ważność ubezpieczenia"),
    ("autocasco", "AC", "autocasco_valid_until", "Kończy się ważność autocasco (AC)"),
)

# The papers whose missing date is itself a case, by code; autocasco is optional.
MISSING_VEHICLE_DOCUMENT_TITLES = {
    "inspection": "Brak daty przeglądu",
    "insurance": "Brak daty OC",
}


def _reachable_vehicles(membership):
    return apply_branch_scope(SchoolVehicle.objects.filter(school=membership.school), membership)


def get_scoped_fleet(membership):
    """The cars ``membership`` reaches that the school still has, i.e. everything not retired.

    Narrowed the way the fleet list is. Not filtered on `is_active`, which `SchoolVehicle.save()` overwrites with `status == ACTIVE`, so filtering on it would hide the car in the garage with a lapsed inspection.
    """

    return _reachable_vehicles(membership).exclude(status=SchoolVehicleStatus.RETIRED)


def count_scoped_fleet(membership, **extra_counts) -> dict[str, int]:
    """The one count of the cars ``membership`` reaches, read by the hub tile and the fleet report.

    ``total`` is the fleet of ``get_scoped_fleet``; retired cars are counted apart and never in it. ``extra_counts`` join the same query.
    """

    counts = _reachable_vehicles(membership).aggregate(
        total=Count("id", filter=~Q(status=SchoolVehicleStatus.RETIRED)),
        active=Count("id", filter=Q(status=SchoolVehicleStatus.ACTIVE)),
        in_service=Count("id", filter=Q(status=SchoolVehicleStatus.SERVICE)),
        retired=Count("id", filter=Q(status=SchoolVehicleStatus.RETIRED)),
        **extra_counts,
    )
    return {key: value or 0 for key, value in counts.items()}


def apply_school_vehicle_filters(queryset, params):
    queryset = filter_by_words(
        queryset, params.get("search"), ("brand", "model", "registration_number")
    )

    category = params.get("category")
    if category:
        queryset = queryset.filter(license_category__code=category.strip().upper())

    vehicle_status = (params.get("status") or "").strip().upper()
    if vehicle_status in SchoolVehicleStatus.values:
        queryset = queryset.filter(status=vehicle_status)

    branch_uuid = params.get("branch")
    if branch_uuid is not None:
        queryset = queryset.filter(branch__uuid=branch_uuid)

    return queryset


def lock_scoped_school_vehicle(membership):
    """One vehicle of the caller's branch, locked for the write about to change it.

    Scoped through the branch rather than the school, so a branch office edits the cars posted to it and not the whole fleet.
    """

    return apply_branch_scope(
        SchoolVehicle.objects.select_for_update()
        .select_related("license_category")
        .filter(school=membership.school),
        membership,
    )


def get_bookable_school_vehicles(school):
    """The cars a lesson may actually be planned in, of one school."""

    return SchoolVehicle.objects.filter(
        school=school,
        status=SchoolVehicleStatus.ACTIVE,
        is_active=True,
    )


def get_scoped_bookable_vehicles(membership):
    """``get_bookable_school_vehicles`` narrowed the way the fleet list is."""

    return apply_branch_scope(get_bookable_school_vehicles(membership.school), membership)
