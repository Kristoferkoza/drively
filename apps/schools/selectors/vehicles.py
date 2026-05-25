from django.db.models import Count, Q

from ..models import DrivingLessonStatus, SchoolVehicle, SchoolVehicleStatus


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


def apply_school_vehicle_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(brand__icontains=search)
            | Q(model__icontains=search)
            | Q(registration_number__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get(
        "kategoria"
    )
    if category:
        queryset = queryset.filter(license_category__code=category.strip().upper())

    vehicle_status = (request.query_params.get("status") or "").strip().upper()
    if vehicle_status in SchoolVehicleStatus.values:
        queryset = queryset.filter(status=vehicle_status)

    return queryset
