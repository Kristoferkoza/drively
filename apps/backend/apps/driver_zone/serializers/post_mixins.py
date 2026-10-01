from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost

from .common import get_material_duration_range_label


class DriverZonePostAuthorMixinBase:
    def get_authorName(self, post) -> str:
        if post.author_name:
            return post.author_name

        # The name is public, so an account without one never falls back to its email address.
        if post.author_id and (full_name := post.author.get_full_name().strip()):
            return full_name

        return f"Zespół {BRAND_NAME}"

    def get_authorEmail(self, post) -> str:
        if post.author_id:
            return post.author.email

        return ""

    def get_authorPublishedMaterialsCount(self, post) -> int:
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return 0

        count = getattr(post, "author_published_materials_count", None)
        if count is not None:
            return count

        if post.author_id:
            return DriverZonePost.objects.filter(
                kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
                status=DriverZonePostStatus.PUBLISHED,
                published_at__lte=timezone.now(),
                author_id=post.author_id,
            ).count()

        if not post.author_name:
            return 0

        return DriverZonePost.objects.filter(
            kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            status=DriverZonePostStatus.PUBLISHED,
            published_at__lte=timezone.now(),
            author_name=post.author_name,
            organization_name=post.organization_name,
        ).count()


class DriverZonePostLabelMixinBase:
    def get_contentFreshnessStatusLabel(self, post) -> str:
        if not post.content_freshness_status:
            return ""

        return post.get_content_freshness_status_display()

    def get_legalScopeLabel(self, post) -> str:
        return post.get_legal_scope_display() if post.legal_scope else ""

    def get_legalImpactLevelLabel(self, post) -> str:
        if not post.legal_impact_level:
            return ""

        return post.get_legal_impact_level_display()

    def get_materialTypeLabel(self, post) -> str:
        return post.get_material_type_display() if post.material_type else ""

    def get_learningCategoryLabel(self, post) -> str:
        return post.get_learning_category_display() if post.learning_category else ""

    def get_courseStageLabel(self, post) -> str:
        return post.get_course_stage_display() if post.course_stage else ""

    def get_materialDifficultyLevelLabel(self, post) -> str:
        if not post.material_difficulty_level:
            return ""

        return post.get_material_difficulty_level_display()

    def get_materialDurationRangeLabel(self, post) -> str:
        return get_material_duration_range_label(post.estimated_learning_minutes)

    def get_commercialLabelLabel(self, post) -> str:
        return post.get_commercial_label_display() if post.commercial_label else ""

    def get_authorVerificationStatusLabel(self, post) -> str:
        if not post.author_verification_status:
            return ""

        return post.get_author_verification_status_display()

    def get_rejectionReasonLabel(self, post) -> str:
        return post.get_rejection_reason_display() if post.rejection_reason else ""


class DriverZonePostTagListMixin:
    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_tags(self, post):
        return [{"value": tag.slug, "label": tag.label} for tag in post.tags.all()]


# No docstring: drf-spectacular would copy it into every serializer built on this.
class DriverZonePostContentFieldsMixin(serializers.Serializer):
    kindLabel = serializers.CharField(source="get_kind_display")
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
    viewCount = serializers.IntegerField(source="view_count")
    updatedAt = serializers.DateTimeField(source="updated_at")


class DriverZoneLegalChangeFieldsMixin(serializers.Serializer):
    sourceLabel = serializers.CharField(max_length=120, required=False, allow_blank=True)
    sourceUrl = serializers.URLField(max_length=200, required=False, allow_blank=True)
    legalScope = serializers.ChoiceField(
        choices=DriverZoneLegalUpdateScope.choices,
        required=False,
        allow_blank=True,
    )
    legalImpactLevel = serializers.ChoiceField(
        choices=DriverZoneLegalImpactLevel.choices,
        required=False,
        allow_blank=True,
    )
    effectiveFrom = serializers.DateField(required=False, allow_null=True)
    summaryForLearners = serializers.CharField(
        max_length=500,
        required=False,
        allow_blank=True,
    )
