from rest_framework import serializers


class DriverZoneExamMistakeSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    slug = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    recommendedAction = serializers.CharField(source="recommended_action")
    materialSearchTag = serializers.CharField(source="material_search_tag")
    licenseCategory = serializers.CharField(source="license_category")
    city = serializers.CharField()
    severity = serializers.CharField()
    updatedAt = serializers.DateTimeField(source="updated_at")


class DriverZoneExamMistakeListSerializer(serializers.Serializer):
    items = DriverZoneExamMistakeSerializer(many=True)
