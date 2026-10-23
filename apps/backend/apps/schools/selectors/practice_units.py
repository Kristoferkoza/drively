from decimal import Decimal

from django.db.models import DecimalField, ExpressionWrapper, F, OuterRef, Q, Subquery, Sum, Value
from django.db.models.functions import Coalesce

from ..models import DrivingLesson, DrivingLessonStatus
from ..services.lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES

# Gone for good: a no-show, or a cancellation that forfeited the hour. An ordinary
# cancellation releases the hour back into the bookable pool, so it was never used.
_LOST_PRACTICE_LESSON = Q(status=DrivingLessonStatus.NO_SHOW) | Q(
    status=DrivingLessonStatus.CANCELLED, hours_forfeited=True
)
RESERVING_PRACTICE_LESSON = Q(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES)
_PRACTICE_UNITS_TOTAL = DecimalField(max_digits=7, decimal_places=2)


def _course_practice_units(lessons):
    # A subquery, so the sum is not multiplied by any other join the course list makes.
    return Coalesce(
        Subquery(
            DrivingLesson.objects.filter(lessons, enrollment=OuterRef("pk"))
            .order_by()
            .values("enrollment")
            .annotate(total=Sum("practice_units"))
            .values("total")
        ),
        Value(Decimal("0.00")),
        output_field=_PRACTICE_UNITS_TOTAL,
    )


def annotate_course_practice_units(enrollments):
    """Every course with the practice hours it has used up and the hours its active lessons reserve."""
    return enrollments.annotate(
        used_practice_units=ExpressionWrapper(
            F("practice_done") + _course_practice_units(_LOST_PRACTICE_LESSON),
            output_field=_PRACTICE_UNITS_TOTAL,
        ),
        reserved_practice_units=_course_practice_units(RESERVING_PRACTICE_LESSON),
    )
