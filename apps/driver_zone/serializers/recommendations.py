from rest_framework import serializers

from apps.driver_zone.serializers.posts import DriverZonePostSerializer


class DriverZoneRecommendationPreferenceSummarySerializer(serializers.Serializer):
    city = serializers.CharField(allow_blank=True)
    courseStage = serializers.CharField(source="course_stage", allow_blank=True)
    courseStageLabel = serializers.CharField(
        source="course_stage_label",
        allow_blank=True,
    )
    licenseCategories = serializers.ListField(
        source="license_categories",
        child=serializers.CharField(),
    )
    topics = serializers.ListField(child=serializers.CharField())
    learningCategories = serializers.ListField(
        source="learning_categories",
        child=serializers.CharField(),
    )
    jobOfferTypes = serializers.ListField(
        source="job_offer_types",
        child=serializers.CharField(),
    )
    interestedInJobOffers = serializers.BooleanField(
        source="interested_in_job_offers",
    )
    hasPreferences = serializers.BooleanField(source="has_preferences")


class DriverZoneRecommendationSectionSerializer(serializers.Serializer):
    id = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    reason = serializers.CharField()
    items = DriverZonePostSerializer(many=True)
    totalCount = serializers.IntegerField(source="total_count", min_value=0)
    emptyTitle = serializers.CharField(source="empty_title")
    emptyDescription = serializers.CharField(source="empty_description")


class DriverZoneRecommendationsResponseSerializer(serializers.Serializer):
    preferenceSummary = DriverZoneRecommendationPreferenceSummarySerializer(
        source="preference_summary",
    )
    sections = DriverZoneRecommendationSectionSerializer(many=True)
