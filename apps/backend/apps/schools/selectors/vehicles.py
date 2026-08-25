from django.db.models import Count, Q
from django.utils import timezone

from ..models import DrivingLessonStatus, SchoolVehicle, SchoolVehicleStatus
from .branch_scope import get_requested_branch_uuid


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

    QA-WEB-070: the two callers of this helper (the student's own booking and
    the available-slots preview behind it) never show the person a vehicle
    picker, so there is nowhere to put a warning, silently handing out a
    vehicle nobody may legally drive is simply not an option there. A null
    date means the school never tracked it, not that it is expired, so that
    vehicle stays eligible (same rule as ``SchoolVehicle.is_inspection_expired``).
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
