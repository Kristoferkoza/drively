from rest_framework import serializers

from apps.driver_zone.selectors.posts.ranges import get_material_duration_range


class DriverZoneFilterOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class DriverZoneTagSerializer(serializers.Serializer):
    value = serializers.CharField(source="slug")
    label = serializers.CharField()  # type: ignore[assignment]


def get_material_duration_range_label(minutes):
    if minutes is None:
        return ""

    return get_material_duration_range(minutes).label
