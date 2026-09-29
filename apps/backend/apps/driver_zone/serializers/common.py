from rest_framework import serializers


class DriverZoneFilterOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class DriverZoneTagSerializer(serializers.Serializer):
    value = serializers.CharField(source="slug")
    label = serializers.CharField()  # type: ignore[assignment]


def get_material_duration_range_label(minutes):
    if minutes is None:
        return ""

    if minutes <= 15:
        return "do 15 min"

    if minutes <= 30:
        return "15-30 min"

    if minutes <= 60:
        return "30-60 min"

    return "powyżej 60 min"
