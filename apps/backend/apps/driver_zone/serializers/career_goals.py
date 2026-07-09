from rest_framework import serializers


class DriverZoneCareerGoalSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    slug = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    licenseCategories = serializers.ListField(
        source="license_categories",
        child=serializers.CharField(),
    )
    requiredQualifications = serializers.ListField(
        source="required_qualifications",
        child=serializers.CharField(),
    )
    requiredDocuments = serializers.ListField(
        source="required_documents",
        child=serializers.CharField(),
    )
    medicalRequirements = serializers.ListField(
        source="medical_requirements",
        child=serializers.CharField(),
    )
    suggestedSteps = serializers.ListField(
        source="suggested_steps",
        child=serializers.CharField(),
    )
    estimatedTimeline = serializers.CharField(source="estimated_timeline")
    costLevel = serializers.CharField(source="cost_level")
    jobOfferType = serializers.CharField(source="job_offer_type")
    materialSearchTag = serializers.CharField(source="material_search_tag")
    updatedAt = serializers.DateTimeField(source="updated_at")


class DriverZoneCareerGoalListSerializer(serializers.Serializer):
    items = DriverZoneCareerGoalSerializer(many=True)
