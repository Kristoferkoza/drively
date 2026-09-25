from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.services.editorial_drafts import EDITORIAL_AGENT_AUTHOR_NAME

from ..post_mixins import (
    DriverZonePostAuthorMixinBase,
    DriverZonePostContentFieldsMixin,
    DriverZonePostLabelMixinBase,
    DriverZonePostTagListMixin,
)
from .status_history import DriverZonePostStatusHistorySerializer


class DriverZoneModerationSubmissionSerializer(
    DriverZonePostAuthorMixinBase,
    DriverZonePostLabelMixinBase,
    DriverZonePostTagListMixin,
    DriverZonePostContentFieldsMixin,
    serializers.ModelSerializer,
):
    isEditorialDraft = serializers.SerializerMethodField()
    statusLabel = serializers.CharField(source="get_status_display")
    authorEmail = serializers.SerializerMethodField()
    moderationNote = serializers.CharField(source="moderation_note", allow_blank=True)
    rejectionReason = serializers.CharField(
        source="rejection_reason",
        allow_blank=True,
    )
    rejectionReasonLabel = serializers.SerializerMethodField()
    tags = serializers.SerializerMethodField()
    statusHistory = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "isEditorialDraft",
            "status",
            "statusLabel",
            "title",
            "excerpt",
            "content",
            "authorName",
            "authorEmail",
            "organizationName",
            "contentFreshnessStatus",
            "contentFreshnessStatusLabel",
            "contentFreshnessNote",
            "contentLastReviewedAt",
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
            "moderationNote",
            "rejectionReason",
            "rejectionReasonLabel",
            "viewCount",
            "tags",
            "statusHistory",
            "createdAt",
            "updatedAt",
        )

    def get_isEditorialDraft(self, obj) -> bool:
        """Whether the source watcher filed this, rather than a person.

        Derived rather than stored, no account plus the agent byline already saying it, and this is the line that becomes a field if a second automation appears.
        """
        return obj.author_id is None and obj.author_name == EDITORIAL_AGENT_AUTHOR_NAME

    @extend_schema_field(DriverZonePostStatusHistorySerializer(many=True))
    def get_statusHistory(self, obj):
        status_history = sorted(
            obj.status_history.all(),
            key=lambda entry: (entry.created_at, entry.id),
        )
        return DriverZonePostStatusHistorySerializer(status_history, many=True).data
