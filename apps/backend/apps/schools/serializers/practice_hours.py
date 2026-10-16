from decimal import Decimal

from rest_framework import serializers

from apps.common.column_ceilings import INTEGER_CEILING
from apps.common.date_fields import BoundedDateField


class CoursePracticeHoursAdditionCreateSerializer(serializers.Serializer):
    """Hours the office adds to a course, in half hours, with an optional instalment."""

    hours = serializers.DecimalField(
        max_digits=4,
        decimal_places=1,
        min_value=Decimal("0.5"),
        max_value=Decimal(20),
    )
    reason = serializers.CharField(max_length=255)
    amount = serializers.IntegerField(
        min_value=1, max_value=INTEGER_CEILING, required=False, allow_null=True
    )
    dueOn = BoundedDateField(required=False, allow_null=True)

    def validate_hours(self, value):
        if value % Decimal("0.5"):
            raise serializers.ValidationError(
                "Godziny jazd dodaje się co pół godziny.", code="hours_granularity"
            )
        return value

    def validate(self, attrs):
        if attrs.get("amount") and not attrs.get("dueOn"):
            raise serializers.ValidationError(
                {"dueOn": "Podaj termin raty za dodane godziny."}, code="due_on_required"
            )
        return attrs


class CoursePracticeHoursAdditionResultSerializer(serializers.Serializer):
    practiceRequired = serializers.FloatField()
    totalPrice = serializers.IntegerField()
