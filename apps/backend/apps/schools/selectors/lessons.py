from datetime import timedelta

from django.db.models import Case, Count, IntegerField, Q, Value, When
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds
from apps.common.search import filter_by_words

from ..models import DrivingLesson, DrivingLessonStatus
from .object_scope import visible_to


# The one rule for a lesson that ended while still scheduled: it happened or it did
# not, and nobody has recorded which yet. The office settles it; the learner waits.
def remaining_today_q(now):
    """Lessons starting on the local day of ``now`` that have not ended: "dziś" on Start, the dashboard tile and the lesson list."""
    start, end = get_local_day_bounds(timezone.localdate(now))
    return Q(starts_at__gte=start, starts_at__lt=end, ends_at__gte=now)


def awaiting_settlement_q(now=None):
    return Q(status=DrivingLessonStatus.SCHEDULED, ends_at__lt=now or timezone.now())


def lesson_awaits_settlement(lesson, now=None):
    return lesson.status == DrivingLessonStatus.SCHEDULED and lesson.ends_at < (
        now or timezone.now()
    )


def apply_instructor_lesson_scope(queryset, membership):
    """Narrow a school-scoped lesson queryset to what `membership` may see.

    `visible_to`, the engine every other branch-columned model goes through, so lessons are not the one surface where the branch setting is decorative.
    """
    return visible_to(queryset, membership, owner_field="instructor")


def lesson_status_q(status, prefix=""):
    """Lessons in ``status``; a cancellation another lesson replaced was a move, not a cancellation."""
    condition = Q(**{f"{prefix}status": status})
    if status == DrivingLessonStatus.CANCELLED:
        condition &= Q(**{f"{prefix}rescheduled_lessons__isnull": True})
    return condition


def with_lesson_status_counts(queryset, *statuses):
    """Annotate ``<status>_lessons_count`` per status, e.g. ``no_show_lessons_count``."""
    return queryset.annotate(
        **{
            f"{status.lower()}_lessons_count": Count(
                "driving_lessons",
                filter=lesson_status_q(status, "driving_lessons__"),
                distinct=True,
            )
            for status in statuses
        }
    )


def get_driving_lesson_queryset():
    return DrivingLesson.objects.select_related(
        "category",
        "enrollment",
        "enrollment__user",
        "driving_hour_balance",
        "driving_hour_balance__user",
        "driving_hour_balance__service",
        "completed_by",
        "scheduled_backdated_by",
        "no_show_marked_by",
        "official_entry",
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

    queryset = filter_by_words(
        queryset,
        params.get("search"),
        (
            "enrollment__user__first_name",
            "enrollment__user__last_name",
            "enrollment__user__email",
            "driving_hour_balance__user__first_name",
            "driving_hour_balance__user__last_name",
            "driving_hour_balance__user__email",
        ),
    )

    category = params.get("category")
    if category:
        queryset = queryset.filter(category__code=category)

    enrollment_uuid = params.get("enrollmentUuid")
    if enrollment_uuid:
        queryset = queryset.filter(enrollment__uuid=enrollment_uuid)

    driving_hour_balance_uuid = params.get("drivingHourBalanceUuid")
    if driving_hour_balance_uuid:
        queryset = queryset.filter(driving_hour_balance__uuid=driving_hour_balance_uuid)

    # Retiring a vehicle names the lessons still booked on it, and the value is
    # validated rather than passed through into an unhandled 500.
    vehicle_uuid = params.get("vehicleUuid")
    if vehicle_uuid:
        queryset = queryset.filter(vehicle__uuid=vehicle_uuid)

    # Runs after the reader's own scope, so naming a colleague only ever narrows it.
    instructor_uuid = params.get("instructorUuid")
    if instructor_uuid:
        queryset = queryset.filter(instructor__user__uuid=instructor_uuid)

    term = params.get("term")
    today = timezone.localdate()
    if term == "today":
        queryset = queryset.filter(remaining_today_q(timezone.now()))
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
    elif scope == "settlement":
        queryset = queryset.filter(awaiting_settlement_q())
    elif scope == "past":
        # History answers "what happened lately": the newest lesson that already
        # started leads, and a cancelled one dated ahead comes after all of them.
        # The other scopes keep time order.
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
        ).order_by(
            Case(
                When(starts_at__gt=timezone.now(), then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            ),
            "-starts_at",
            "-id",
        )

    branch_uuid = params.get("branch")
    if branch_uuid is not None:
        queryset = queryset.filter(branch__uuid=branch_uuid)

    return queryset
