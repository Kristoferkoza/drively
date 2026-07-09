from rest_framework import serializers

from .serializers import DriverZoneModerationSubmissionSerializer


class DriverZoneModerationSubmissionQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationSubmissionSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZoneUserSubmissionQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationSubmissionSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
