from rest_framework import serializers

from apps.driver_zone.models import DriverZonePost

from ..common import DriverZoneTagSerializer
from ..post_mixins import (
    DriverZonePaidContentMixin,
    DriverZonePostAuthorMixinBase,
    DriverZonePostLabelMixinBase,
)
from .user_state import DriverZonePostUserStateMixin


class DriverZonePostSerializer(
    DriverZonePaidContentMixin,
    DriverZonePostAuthorMixinBase,
    DriverZonePostLabelMixinBase,
    DriverZonePostUserStateMixin,
    serializers.ModelSerializer,
):
    kindLabel = serializers.CharField(source="get_kind_display")
    content = serializers.SerializerMethodField()
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(
        source="organization_name",
        allow_blank=True,
    )
    contentFreshnessStatus = serializers.CharField(
        source="content_freshness_status",
    )
    contentFreshnessStatusLabel = serializers.SerializerMethodField()
    contentFreshnessNote = serializers.CharField(
        source="content_freshness_note",
        allow_blank=True,
    )
    contentLastReviewedAt = serializers.DateTimeField(
        source="content_last_reviewed_at",
        allow_null=True,
    )
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    sourceUrl = serializers.URLField(source="source_url", allow_blank=True)
    legalScope = serializers.CharField(source="legal_scope", allow_blank=True)
    legalScopeLabel = serializers.SerializerMethodField()
    legalImpactLevel = serializers.CharField(
        source="legal_impact_level",
        allow_blank=True,
    )
    legalImpactLevelLabel = serializers.SerializerMethodField()
    effectiveFrom = serializers.DateField(source="effective_from", allow_null=True)
    summaryForLearners = serializers.CharField(
        source="summary_for_learners",
        allow_blank=True,
    )
    summaryForSchools = serializers.CharField(
        source="summary_for_schools",
        allow_blank=True,
    )
    summaryForInstructors = serializers.CharField(
        source="summary_for_instructors",
        allow_blank=True,
    )
    summaryForProfessionalDrivers = serializers.CharField(
        source="summary_for_professional_drivers",
        allow_blank=True,
    )
    lastVerifiedAt = serializers.DateTimeField(
        source="last_verified_at",
        allow_null=True,
    )
    checkedByName = serializers.CharField(source="checked_by_name", allow_blank=True)
    checkedByRole = serializers.CharField(source="checked_by_role", allow_blank=True)
    isLegalAlert = serializers.BooleanField(source="is_legal_alert")
    legalAlertTitle = serializers.CharField(
        source="legal_alert_title",
        allow_blank=True,
    )
    legalAlertSummary = serializers.CharField(
        source="legal_alert_summary",
        allow_blank=True,
    )
    legalAlertExpiresAt = serializers.DateTimeField(
        source="legal_alert_expires_at",
        allow_null=True,
    )
    contactEmail = serializers.EmailField(source="contact_email", allow_blank=True)
    contactPhone = serializers.CharField(source="contact_phone", allow_blank=True)
    licenseCategory = serializers.CharField(
        source="license_category",
        allow_blank=True,
    )
    materialType = serializers.CharField(source="material_type", allow_blank=True)
    materialTypeLabel = serializers.SerializerMethodField()
    learningCategory = serializers.CharField(source="learning_category", allow_blank=True)
    learningCategoryLabel = serializers.SerializerMethodField()
    courseStage = serializers.CharField(source="course_stage", allow_blank=True)
    courseStageLabel = serializers.SerializerMethodField()
    priceType = serializers.CharField(source="price_type", allow_blank=True)
    priceTypeLabel = serializers.SerializerMethodField()
    materialDifficultyLevel = serializers.CharField(
        source="material_difficulty_level",
        allow_blank=True,
    )
    materialDifficultyLevelLabel = serializers.SerializerMethodField()
    estimatedLearningMinutes = serializers.IntegerField(
        source="estimated_learning_minutes",
        allow_null=True,
    )
    materialDurationRangeLabel = serializers.SerializerMethodField()
    learningGoal = serializers.CharField(source="learning_goal", allow_blank=True)
    practiceTasks = serializers.CharField(source="practice_tasks", allow_blank=True)
    recommendedAfterProblem = serializers.CharField(
        source="recommended_after_problem",
        allow_blank=True,
    )
    priceAmount = serializers.DecimalField(
        source="price_amount",
        max_digits=8,
        decimal_places=2,
        coerce_to_string=False,
        allow_null=True,
    )
    priceCurrency = serializers.CharField(source="price_currency", allow_blank=True)
    isDrivelyIntermediated = serializers.BooleanField(
        source="is_drively_intermediated",
    )
    isPremiumIncluded = serializers.BooleanField(source="is_premium_included")
    requiresPayment = serializers.SerializerMethodField()
    hasAccess = serializers.SerializerMethodField()
    paymentSourceType = serializers.SerializerMethodField()
    commercialLabel = serializers.CharField(source="commercial_label", allow_blank=True)
    commercialLabelLabel = serializers.SerializerMethodField()
    authorRole = serializers.CharField(source="author_role", allow_blank=True)
    authorCity = serializers.CharField(source="author_city", allow_blank=True)
    authorSchoolName = serializers.CharField(
        source="author_school_name",
        allow_blank=True,
    )
    authorBio = serializers.CharField(source="author_bio", allow_blank=True)
    authorVerificationStatus = serializers.CharField(
        source="author_verification_status",
        allow_blank=True,
    )
    authorVerificationStatusLabel = serializers.SerializerMethodField()
    authorPublishedMaterialsCount = serializers.SerializerMethodField()
    isSaved = serializers.SerializerMethodField()
    isCompleted = serializers.SerializerMethodField()
    ratingAverage = serializers.DecimalField(
        source="rating_average",
        max_digits=3,
        decimal_places=2,
        coerce_to_string=False,
    )
    ratingCount = serializers.IntegerField(source="rating_count")
    viewCount = serializers.IntegerField(source="view_count")
    myRating = serializers.SerializerMethodField()
    isFeatured = serializers.BooleanField(source="is_featured")
    tags = DriverZoneTagSerializer(many=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)
    updatedAt = serializers.DateTimeField(source="updated_at")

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
            "priceType",
            "priceTypeLabel",
            "materialDifficultyLevel",
            "materialDifficultyLevelLabel",
            "estimatedLearningMinutes",
            "materialDurationRangeLabel",
            "learningGoal",
            "practiceTasks",
            "recommendedAfterProblem",
            "priceAmount",
            "priceCurrency",
            "isDrivelyIntermediated",
            "isPremiumIncluded",
            "requiresPayment",
            "hasAccess",
            "paymentSourceType",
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
            "ratingAverage",
            "ratingCount",
            "viewCount",
            "myRating",
            "isFeatured",
            "tags",
            "publishedAt",
            "updatedAt",
        )
