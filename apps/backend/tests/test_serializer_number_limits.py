"""A number declared by hand gets no column ceiling: past it the write is a DataError and a 500."""

from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.schools.serializers.instructor_settlements import InstructorHourlyRateSerializer
from apps.schools.serializers.pricing import SchoolCourseOfferWriteSerializer
from apps.schools.serializers.services import SchoolServiceWriteSerializer
from apps.schools.serializers.students import SchoolStudentEnrollmentCreateSerializer
from tests.helpers.request_serializers import request_body_serializers

CALENDAR = "apps.schools.serializers.calendar"
PRZELEWY24 = "apps.payments.serializers.provider_events.Przelewy24NotificationSerializer"

# What these fields receive never reaches an integer column as sent.
NOT_STORED_AS_SENT = {
    # Refused unless 60, 90 or 120 minutes.
    f"{CALENDAR}.SchoolCalendarBookableSlotCreateSerializer.durationMinutes",
    f"{CALENDAR}.SchoolCalendarBookableSlotGenerationPreviewRequestSerializer.preferredDurationMinutes",
    f"{CALENDAR}.SchoolCalendarGeneratedBookableSlotCommitItemSerializer.durationMinutes",
    f"{CALENDAR}.SchoolCalendarInstructorPreferencesRequestSerializer.preferredLessonDurationMinutes",
    # Prices a preview and saves nothing.
    "apps.payments.serializers.promotions.PaymentPromotionCodePreviewSerializer.amount",
    # The operator's signed notification: the amount is read from our own checkout session
    # and the order id only names the event.
    f"{PRZELEWY24}.amount",
    f"{PRZELEWY24}.merchantId",
    f"{PRZELEWY24}.methodId",
    f"{PRZELEWY24}.orderId",
    f"{PRZELEWY24}.originAmount",
    f"{PRZELEWY24}.posId",
}


def _unbounded_number_fields(input_serializers):
    offenders = set()
    for serializer in input_serializers:
        for name, field in getattr(serializer, "_declared_fields", {}).items():
            if field.read_only:
                continue
            number = field.child if isinstance(field, serializers.ListField) else field
            if not isinstance(number, (serializers.IntegerField, serializers.FloatField)):
                continue
            if number.max_value is None or number.max_value > INTEGER_CEILING:
                offenders.add(f"{serializer.__module__}.{serializer.__qualname__}.{name}")
    return offenders


def test_a_request_number_has_a_ceiling_or_a_reason_it_needs_none():
    assert _unbounded_number_fields(request_body_serializers()) == NOT_STORED_AS_SENT


def test_the_check_reaches_the_prices_that_answered_500():
    assert {
        SchoolStudentEnrollmentCreateSerializer,
        SchoolCourseOfferWriteSerializer,
        SchoolServiceWriteSerializer,
        InstructorHourlyRateSerializer,
    } <= request_body_serializers()


def test_a_number_without_a_ceiling_or_above_the_column_is_reported():
    class Price(serializers.Serializer):
        bare = serializers.IntegerField(min_value=0)
        oversized = serializers.IntegerField(max_value=INTEGER_CEILING + 1)
        ratio = serializers.FloatField()
        quantities = serializers.ListField(child=serializers.IntegerField())
        bounded = serializers.IntegerField(max_value=INTEGER_CEILING)
        shown = serializers.IntegerField(read_only=True)

    found = {offender.rsplit(".", 1)[1] for offender in _unbounded_number_fields({Price})}

    assert found == {"bare", "oversized", "ratio", "quantities"}
