from rest_framework import serializers

from .serializers import DriverZonePostSerializer


class DriverZonePostListResponseSerializer(serializers.Serializer):
    items = DriverZonePostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
