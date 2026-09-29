from rest_framework import serializers

from apps.common.date_fields import BoundedDateField
from apps.common.query_serializers import resolve_date_range

from .calendar import CalendarEventSerializer


class UserCalendarRangeQuerySerializer(serializers.Serializer):
    dateFrom = BoundedDateField(required=False)
    dateTo = BoundedDateField(required=False)

    def validate(self, attrs):
        return resolve_date_range(
            attrs, too_long_message="Zakres kalendarza może obejmować maksymalnie 31 dni."
        )


class UserCalendarEventSerializer(CalendarEventSerializer):
    # Aggregate metadata.
    schoolUuid = serializers.CharField()
    schoolName = serializers.CharField()
    roleLabel = serializers.CharField()
    sourceLabel = serializers.CharField(allow_blank=True)
    manageable = serializers.BooleanField()
    sourceContextKind = serializers.CharField()
    sourceContextUuid = serializers.CharField()


class UserCalendarLegendItemSerializer(serializers.Serializer):
    type = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    defaultHidden = serializers.BooleanField()


class UserCalendarRangeResponseSerializer(serializers.Serializer):
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    timezone = serializers.CharField()
    events = UserCalendarEventSerializer(many=True)
    legend = UserCalendarLegendItemSerializer(many=True)
