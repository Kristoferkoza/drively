from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZoneMaterialPriceType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
)
from apps.payments.entitlements import user_has_driver_zone_material_access

from .common import DriverZoneTagSerializer, get_material_duration_range_label


class DriverZonePostSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    content = serializers.SerializerMethodField()
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(
        source="organization_name",
        allow_blank=True,
    )
    employerVerificationStatus = serializers.CharField(
        source="employer_verification_status",
        allow_blank=True,
    )
    employerVerificationStatusLabel = serializers.SerializerMethodField()
    employerDescription = serializers.CharField(
        source="employer_description",
        allow_blank=True,
    )
    employerWebsiteUrl = serializers.URLField(
        source="employer_website_url",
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
    externalUrl = serializers.URLField(source="external_url", allow_blank=True)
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
    purchaseUrl = serializers.URLField(source="purchase_url", allow_blank=True)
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
    authorUrl = serializers.URLField(source="author_url", allow_blank=True)
    authorBio = serializers.CharField(source="author_bio", allow_blank=True)
    authorVerificationStatus = serializers.CharField(
        source="author_verification_status",
        allow_blank=True,
    )
    authorVerificationStatusLabel = serializers.SerializerMethodField()
    authorPublishedMaterialsCount = serializers.SerializerMethodField()
    jobOfferType = serializers.CharField(source="job_offer_type", allow_blank=True)
    jobOfferTypeLabel = serializers.SerializerMethodField()
    jobContractType = serializers.CharField(source="job_contract_type", allow_blank=True)
    jobContractTypeLabel = serializers.SerializerMethodField()
    jobRequirements = serializers.CharField(
        source="job_requirements",
        allow_blank=True,
    )
    jobResponsibilities = serializers.CharField(
        source="job_responsibilities",
        allow_blank=True,
    )
    jobWorkMode = serializers.CharField(source="job_work_mode", allow_blank=True)
    jobWorkModeLabel = serializers.SerializerMethodField()
    jobWorkSystem = serializers.CharField(source="job_work_system", allow_blank=True)
    jobSalary = serializers.CharField(source="job_salary", allow_blank=True)
    jobSalaryMin = serializers.IntegerField(source="job_salary_min", allow_null=True)
    jobSalaryMax = serializers.IntegerField(source="job_salary_max", allow_null=True)
    jobBenefits = serializers.CharField(source="job_benefits", allow_blank=True)
    jobApplicationDeadline = serializers.DateField(
        source="job_application_deadline",
        allow_null=True,
    )
    isRemoteRecruitment = serializers.BooleanField(source="is_remote_recruitment")
    jobExperienceLevel = serializers.CharField(
        source="job_experience_level",
        allow_blank=True,
    )
    jobExperienceLevelLabel = serializers.SerializerMethodField()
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
    ctaClickCount = serializers.IntegerField(source="cta_click_count")
    myRating = serializers.SerializerMethodField()
    isFeatured = serializers.BooleanField(source="is_featured")
    isReportedByMe = serializers.SerializerMethodField()
    tags = DriverZoneTagSerializer(many=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)
    updatedAt = serializers.DateTimeField(source="updated_at")
    expiresAt = serializers.DateTimeField(source="expires_at", allow_null=True)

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
            "employerVerificationStatus",
            "employerVerificationStatusLabel",
            "employerDescription",
            "employerWebsiteUrl",
            "sourceLabel",
            "sourceUrl",
            "externalUrl",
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
            "purchaseUrl",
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
            "authorUrl",
            "authorBio",
            "authorVerificationStatus",
            "authorVerificationStatusLabel",
            "authorPublishedMaterialsCount",
            "jobOfferType",
            "jobOfferTypeLabel",
            "jobContractType",
            "jobContractTypeLabel",
            "jobRequirements",
            "jobResponsibilities",
            "jobWorkMode",
            "jobWorkModeLabel",
            "jobWorkSystem",
            "jobSalary",
            "jobSalaryMin",
            "jobSalaryMax",
            "jobBenefits",
            "jobApplicationDeadline",
            "isRemoteRecruitment",
            "jobExperienceLevel",
            "jobExperienceLevelLabel",
            "isSaved",
            "isCompleted",
            "ratingAverage",
            "ratingCount",
            "viewCount",
            "ctaClickCount",
            "myRating",
            "isFeatured",
            "isReportedByMe",
            "tags",
            "publishedAt",
            "updatedAt",
            "expiresAt",
        )


    def get_requiresPayment(self, post):
        return (
            post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
            and post.is_drively_intermediated
            and post.price_type in (
                DriverZoneMaterialPriceType.PAID,
                DriverZoneMaterialPriceType.FREEMIUM,
            )
            and bool(post.price_amount)
        )

    def get_hasAccess(self, post):
        if not self.get_requiresPayment(post):
            return True

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return user_has_driver_zone_material_access(
            request.user,
            str(post.uuid),
            premium_included=post.is_premium_included,
        )

    def get_paymentSourceType(self, post):
        if not self.get_requiresPayment(post):
            return ""

        return "driver_zone_material"

    def get_content(self, post):
        if self.get_requiresPayment(post) and not self.get_hasAccess(post):
            return post.excerpt

        return post.content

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

    def get_isReportedByMe(self, post):
        reported_post_ids = self.context.get("reported_post_ids")
        if reported_post_ids is not None:
            return post.pk in reported_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return DriverZoneContentReport.objects.filter(
            user=request.user,
            post=post,
            status=DriverZoneContentReportStatus.OPEN,
        ).exists()

    def get_isSaved(self, post):
        if post.kind not in (
            DriverZonePostKind.EDUCATIONAL_MATERIAL,
            DriverZonePostKind.JOB_OFFER,
        ):
            return False

        saved_post_ids = self.context.get("saved_post_ids")
        if saved_post_ids is not None:
            return post.pk in saved_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return DriverZoneSavedEducationalMaterial.objects.filter(
                user=request.user,
                post=post,
            ).exists()

        return DriverZoneSavedJobOffer.objects.filter(
            user=request.user,
            post=post,
        ).exists()

    def get_isCompleted(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return False

        completed_post_ids = self.context.get("completed_post_ids")
        if completed_post_ids is not None:
            return post.pk in completed_post_ids

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        return DriverZoneCompletedEducationalMaterial.objects.filter(
            user=request.user,
            post=post,
        ).exists()

    def get_myRating(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return None

        material_rating_values = self.context.get("material_rating_values")
        if material_rating_values is not None:
            return material_rating_values.get(post.pk)

        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return None

        return DriverZoneEducationalMaterialRating.objects.filter(
            user=request.user,
            post=post,
        ).values_list("value", flat=True).first()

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

    def get_employerVerificationStatusLabel(self, post):
        if not post.employer_verification_status:
            return ""

        return post.get_employer_verification_status_display()

    def get_jobOfferTypeLabel(self, post):
        if not post.job_offer_type:
            return ""

        return post.get_job_offer_type_display()

    def get_jobContractTypeLabel(self, post):
        return post.get_job_contract_type_display() if post.job_contract_type else ""

    def get_jobWorkModeLabel(self, post):
        if not post.job_work_mode:
            return ""

        return post.get_job_work_mode_display()

    def get_jobExperienceLevelLabel(self, post):
        if not post.job_experience_level:
            return ""

        return post.get_job_experience_level_display()

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"


class DriverZonePostListResponseSerializer(serializers.Serializer):
    items = DriverZonePostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
