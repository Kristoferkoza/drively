from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT
from apps.payments.entitlements import get_driver_zone_material_entitlement_code

from .common import get_material_duration_range_label


class DriverZonePaidContentMixin:
    def get_requiresPayment(self, post):
        return (
            post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
            and post.is_drively_intermediated
            and post.price_type
            in (
                DriverZoneMaterialPriceType.PAID,
                DriverZoneMaterialPriceType.FREEMIUM,
            )
            and bool(post.price_amount)
        )

    def get_hasAccess(self, post):
        if not self.get_requiresPayment(post):
            return True

        entitlement_codes: set[str] = self.context.get("user_entitlement_codes", set())
        material_code = get_driver_zone_material_entitlement_code(str(post.uuid))
        if material_code in entitlement_codes:
            return True
        if post.is_premium_included and PREMIUM_ACCESS_ENTITLEMENT in entitlement_codes:
            return True
        return False

    def get_paymentSourceType(self, post):
        if not self.get_requiresPayment(post):
            return ""

        return "driver_zone_material"

    def get_content(self, post):
        if self.get_requiresPayment(post) and not self.get_hasAccess(post):
            return post.excerpt

        return post.content


class DriverZonePostAuthorMixinBase:
    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drivingo"

    def get_authorEmail(self, post):
        if post.author_id:
            return post.author.email

        return ""

    def get_authorPublishedMaterialsCount(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return 0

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
    def get_contentFreshnessStatusLabel(self, post):
        if not post.content_freshness_status:
            return ""

        return post.get_content_freshness_status_display()

    def get_legalScopeLabel(self, post):
        return post.get_legal_scope_display() if post.legal_scope else ""

    def get_legalImpactLevelLabel(self, post):
        if not post.legal_impact_level:
            return ""

        return post.get_legal_impact_level_display()

    def get_materialTypeLabel(self, post):
        return post.get_material_type_display() if post.material_type else ""

    def get_learningCategoryLabel(self, post):
        return post.get_learning_category_display() if post.learning_category else ""

    def get_courseStageLabel(self, post):
        return post.get_course_stage_display() if post.course_stage else ""

    def get_priceTypeLabel(self, post):
        return post.get_price_type_display() if post.price_type else ""

    def get_materialDifficultyLevelLabel(self, post):
        if not post.material_difficulty_level:
            return ""

        return post.get_material_difficulty_level_display()

    def get_materialDurationRangeLabel(self, post):
        return get_material_duration_range_label(post.estimated_learning_minutes)

    def get_commercialLabelLabel(self, post):
        return post.get_commercial_label_display() if post.commercial_label else ""

    def get_authorVerificationStatusLabel(self, post):
        if not post.author_verification_status:
            return ""

        return post.get_author_verification_status_display()

    def get_employerVerificationStatusLabel(self, post):
        if not post.employer_verification_status:
            return ""

        return post.get_employer_verification_status_display()

    def get_jobOfferTypeLabel(self, post):
        return post.get_job_offer_type_display() if post.job_offer_type else ""

    def get_jobContractTypeLabel(self, post):
        return post.get_job_contract_type_display() if post.job_contract_type else ""

    def get_jobWorkModeLabel(self, post):
        return post.get_job_work_mode_display() if post.job_work_mode else ""

    def get_jobExperienceLevelLabel(self, post):
        if not post.job_experience_level:
            return ""

        return post.get_job_experience_level_display()

    def get_rejectionReasonLabel(self, post):
        return post.get_rejection_reason_display() if post.rejection_reason else ""


class DriverZonePostTagListMixin:
    def get_tags(self, post):
        return [{"value": tag.slug, "label": tag.label} for tag in post.tags.all()]
