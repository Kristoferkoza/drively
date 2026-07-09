from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from ..models import DrivingLesson, DrivingLessonStatus
from .common import get_local_day_bounds


def get_driving_lesson_queryset():
    return DrivingLesson.objects.select_related(
        "category",
        "enrollment",
        "enrollment__user",
        "driving_hour_balance",
        "driving_hour_balance__user",
        "driving_hour_balance__service",
        "completed_by",
        "no_show_marked_by",
        "instructor",
        "instructor__user",
        "school",
        "vehicle",
    )


def get_lesson_status_filters(request):
    raw_statuses = request.query_params.getlist("status")
    status_aliases = {
        "proposed": DrivingLessonStatus.PROPOSED,
        "scheduled": DrivingLessonStatus.SCHEDULED,
        "completed": DrivingLessonStatus.COMPLETED,
        "cancelled": DrivingLessonStatus.CANCELLED,
        "expired": DrivingLessonStatus.EXPIRED,
        "no_show": DrivingLessonStatus.NO_SHOW,
        "no-show": DrivingLessonStatus.NO_SHOW,
    }

    statuses = []
    for raw_status in raw_statuses:
        normalized = raw_status.strip()
        if not normalized:
            continue
        normalized_upper = normalized.upper()
        statuses.append(status_aliases.get(normalized.lower(), normalized_upper))

    valid_statuses = set(DrivingLessonStatus.values)
    return [status for status in statuses if status in valid_statuses]


def apply_school_lesson_filters(queryset, request):
    statuses = get_lesson_status_filters(request)
    if statuses:
        queryset = queryset.filter(status__in=statuses)

    search = (
        request.query_params.get("search") or request.query_params.get("szukaj") or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
            | Q(driving_hour_balance__user__first_name__icontains=search)
            | Q(driving_hour_balance__user__last_name__icontains=search)
            | Q(driving_hour_balance__user__email__icontains=search)
        )

    category = request.query_params.get("category") or request.query_params.get("kategoria")
    if category:
        queryset = queryset.filter(category__code=category)

    enrollment_uuid = (
        request.query_params.get("enrollmentUuid")
        or request.query_params.get("courseUuid")
        or request.query_params.get("course")
    )
    if enrollment_uuid:
        queryset = queryset.filter(enrollment__uuid=enrollment_uuid)

    driving_hour_balance_uuid = (
        request.query_params.get("drivingHourBalanceUuid")
        or request.query_params.get("balanceUuid")
        or request.query_params.get("balance")
    )
    if driving_hour_balance_uuid:
        queryset = queryset.filter(driving_hour_balance__uuid=driving_hour_balance_uuid)

    term = request.query_params.get("term") or request.query_params.get("termin")
    today = timezone.localdate()
    if term == "today":
        start, end = get_local_day_bounds(today)
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)
    elif term == "tomorrow":
        start, end = get_local_day_bounds(today + timedelta(days=1))
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)
    elif term == "next_7_days":
        start, _ = get_local_day_bounds(today)
        _, end = get_local_day_bounds(today + timedelta(days=7))
        queryset = queryset.filter(starts_at__gte=start, starts_at__lt=end)

    scope = request.query_params.get("scope")
    if scope == "upcoming":
        queryset = queryset.filter(ends_at__gte=timezone.now())
    elif scope == "past":
        queryset = queryset.filter(
            Q(ends_at__lt=timezone.now())
            | Q(
                status__in=[
                    DrivingLessonStatus.COMPLETED,
                    DrivingLessonStatus.CANCELLED,
                    DrivingLessonStatus.EXPIRED,
                    DrivingLessonStatus.NO_SHOW,
                ]
            )
        )

    return queryset
