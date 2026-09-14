from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost

from .common import get_material_duration_range_label


class DriverZonePostAuthorMixinBase:
    def get_authorName(self, post) -> str:
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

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
