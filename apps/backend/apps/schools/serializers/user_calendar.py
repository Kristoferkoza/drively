from rest_framework import serializers

from apps.common.query_serializers import resolve_date_range


class UserCalendarRangeQuerySerializer(serializers.Serializer):
    dateFrom = serializers.DateField(required=False)
    dateTo = serializers.DateField(required=False)

    def validate(self, attrs):
        return resolve_date_range(
            attrs, too_long_message="Zakres kalendarza może obejmować maksymalnie 31 dni."
        )


class UserCalendarEventSerializer(serializers.Serializer):
    type = serializers.CharField()
    uuid = serializers.CharField(allow_blank=True)
    date = serializers.DateField()
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    startTime = serializers.CharField()
    endTime = serializers.CharField()
    title = serializers.CharField()
    subtitle = serializers.CharField(allow_blank=True)
    status = serializers.CharField(allow_blank=True)
    statusLabel = serializers.CharField(allow_blank=True)
    tone = serializers.CharField()
    note = serializers.CharField(allow_blank=True)
    isBlocking = serializers.BooleanField()
    source = serializers.CharField(allow_blank=True)
    instructorUuid = serializers.UUIDField(allow_null=True)
    instructorName = serializers.CharField()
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
    label = serializers.CharField()
    defaultHidden = serializers.BooleanField()


class UserCalendarRangeResponseSerializer(serializers.Serializer):
    dateFrom = serializers.DateField()
    dateTo = serializers.DateField()
    timezone = serializers.CharField()
    events = UserCalendarEventSerializer(many=True)
    legend = UserCalendarLegendItemSerializer(many=True)
