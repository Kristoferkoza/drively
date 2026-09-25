from rest_framework import serializers

from apps.driver_zone.models import DriverZonePost

from ..common import DriverZoneTagSerializer
from ..post_mixins import (
    DriverZonePostAuthorMixinBase,
    DriverZonePostContentFieldsMixin,
    DriverZonePostLabelMixinBase,
)
from .user_state import DriverZonePostUserStateMixin


class DriverZonePostSerializer(
    DriverZonePostAuthorMixinBase,
    DriverZonePostLabelMixinBase,
    DriverZonePostUserStateMixin,
    DriverZonePostContentFieldsMixin,
    serializers.ModelSerializer,
):
    content = serializers.CharField()
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    sourceUrl = serializers.URLField(source="source_url", allow_blank=True)
    isSaved = serializers.SerializerMethodField()
    isCompleted = serializers.SerializerMethodField()
    isFeatured = serializers.BooleanField(source="is_featured")
    tags = DriverZoneTagSerializer(many=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "title",
            "excerpt",
            "content",
            "authorName",
            "organizationName",
            "contentFreshnessStatus",
            "contentFreshnessStatusLabel",
            "contentFreshnessNote",
            "contentLastReviewedAt",
            "sourceLabel",
            "sourceUrl",
            "legalScope",
            "legalScopeLabel",
            "legalImpactLevel",
            "legalImpactLevelLabel",
            "effectiveFrom",
            "summaryForLearners",
            "summaryForSchools",
            "summaryForInstructors",
            "summaryForProfessionalDrivers",
            "lastVerifiedAt",
            "checkedByName",
            "checkedByRole",
            "isLegalAlert",
            "legalAlertTitle",
            "legalAlertSummary",
            "legalAlertExpiresAt",
            "contactEmail",
            "contactPhone",
            "city",
            "licenseCategory",
            "materialType",
            "materialTypeLabel",
            "learningCategory",
            "learningCategoryLabel",
            "courseStage",
            "courseStageLabel",
            "materialDifficultyLevel",
            "materialDifficultyLevelLabel",
            "estimatedLearningMinutes",
            "materialDurationRangeLabel",
            "learningGoal",
            "practiceTasks",
            "recommendedAfterProblem",
            "commercialLabel",
            "commercialLabelLabel",
            "authorRole",
            "authorCity",
            "authorSchoolName",
            "authorBio",
            "authorVerificationStatus",
            "authorVerificationStatusLabel",
            "authorPublishedMaterialsCount",
            "isSaved",
            "isCompleted",
            "viewCount",
            "isFeatured",
            "tags",
            "publishedAt",
            "updatedAt",
        )
