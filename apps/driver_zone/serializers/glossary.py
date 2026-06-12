from rest_framework import serializers


class DriverZoneGlossaryTermSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    slug = serializers.CharField()
    term = serializers.CharField()
    description = serializers.CharField(source="short_description")
    longDescription = serializers.CharField(source="description")
    category = serializers.CharField()
    sourceLabel = serializers.CharField(source="source_label")
    sourceUrl = serializers.URLField(source="source_url")
    updatedAt = serializers.DateTimeField(source="updated_at")


class DriverZoneGlossaryTermListSerializer(serializers.Serializer):
    items = DriverZoneGlossaryTermSerializer(many=True)
