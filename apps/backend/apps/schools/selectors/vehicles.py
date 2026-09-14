from django.db.models import Count, Q
from django.utils import timezone

from ..models import DrivingLessonStatus, SchoolVehicle, SchoolVehicleStatus
from .branch_scope import apply_branch_scope, get_requested_branch_uuid


def get_school_vehicle_queryset(school):
    return (
        SchoolVehicle.objects.filter(school=school)
        .select_related("license_category")
        .annotate(
            scheduled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.SCHEDULED),
                distinct=True,
            ),
            completed_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.COMPLETED),
                distinct=True,
            ),
        )
        .order_by("license_category__display_order", "brand", "model")
    )


def exclude_vehicles_with_expired_documents(queryset):
    """Drop a vehicle whose mandatory inspection or OC insurance has lapsed.

    Both callers book without showing a vehicle picker, so there is nowhere to put a warning, and a null date means the school never tracked it rather than that it lapsed.
    """
    today = timezone.localdate()
    return queryset.exclude(
        Q(inspection_valid_until__lt=today) | Q(insurance_valid_until__lt=today)
    )


def apply_school_vehicle_filters(queryset, request):
    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(brand__icontains=search)
            | Q(model__icontains=search)
            | Q(registration_number__icontains=search)
        )

    category = request.query_params.get("category")
    if category:
        queryset = queryset.filter(license_category__code=category.strip().upper())

    vehicle_status = (request.query_params.get("status") or "").strip().upper()
    if vehicle_status in SchoolVehicleStatus.values:
        queryset = queryset.filter(status=vehicle_status)

    branch_uuid = get_requested_branch_uuid(request)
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
