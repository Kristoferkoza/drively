from datetime import timedelta

from django.db.models import Q
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ..models import DrivingLesson, DrivingLessonStatus
from .object_scope import visible_to


def apply_instructor_lesson_scope(queryset, membership):
    """Narrow a school-scoped lesson queryset to what `membership` may see.

    `visible_to`, the engine every other branch-columned model goes through, so lessons are not the one surface where the branch setting is decorative.
    """
    return visible_to(queryset, membership, owner_field="instructor")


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


def get_lesson_status_filters(params):
    raw_statuses = params.get("status") or []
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


def apply_school_lesson_filters(queryset, params):
    statuses = get_lesson_status_filters(params)
    if statuses:
        queryset = queryset.filter(status__in=statuses)

    search = (params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(enrollment__user__first_name__icontains=search)
            | Q(enrollment__user__last_name__icontains=search)
            | Q(enrollment__user__email__icontains=search)
            | Q(driving_hour_balance__user__first_name__icontains=search)
            | Q(driving_hour_balance__user__last_name__icontains=search)
            | Q(driving_hour_balance__user__email__icontains=search)
        )

    category = params.get("category")
    if category:
        queryset = queryset.filter(category__code=category)

    enrollment_uuid = (
        params.get("enrollmentUuid") or params.get("courseUuid") or params.get("course")
    )
    if enrollment_uuid:
        queryset = queryset.filter(enrollment__uuid=enrollment_uuid)

    driving_hour_balance_uuid = (
        params.get("drivingHourBalanceUuid") or params.get("balanceUuid") or params.get("balance")
    )
    if driving_hour_balance_uuid:
        queryset = queryset.filter(driving_hour_balance__uuid=driving_hour_balance_uuid)

    # Retiring a vehicle names the lessons still booked on it, and the value is
    # validated rather than passed through into an unhandled 500.
    vehicle_uuid = params.get("vehicleUuid") or params.get("vehicle")
    if vehicle_uuid:
        queryset = queryset.filter(vehicle__uuid=vehicle_uuid)

    term = params.get("term")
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

    scope = params.get("scope")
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

    branch_uuid = params.get("branch")
    if branch_uuid is not None:
        queryset = queryset.filter(branch__uuid=branch_uuid)

    return queryset
