import uuid
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

from .choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneCommercialLabel,
    DriverZoneContentFreshnessStatus,
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneCourseStage,
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)
from .constants import DRIVER_ZONE_JOB_OFFER_DEFAULT_EXPIRY_DAYS


class DriverZoneTag(models.Model):
    slug = models.SlugField(max_length=80, unique=True)
    label = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("label",)

    def __str__(self) -> str:
        return self.label


class DriverZonePost(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    kind = models.CharField(
        max_length=32,
        choices=DriverZonePostKind.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=DriverZonePostStatus.choices,
        default=DriverZonePostStatus.PENDING,
    )
    title = models.CharField(max_length=180)
    excerpt = models.CharField(max_length=280)
    content = models.TextField()
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_posts",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    author_name = models.CharField(max_length=150, blank=True)
    organization_name = models.CharField(max_length=150, blank=True)
    employer_verification_status = models.CharField(
        max_length=40,
        choices=DriverZoneEmployerVerificationStatus.choices,
        blank=True,
    )
    employer_description = models.CharField(max_length=500, blank=True)
    employer_website_url = models.URLField(blank=True)
    source_label = models.CharField(max_length=120, blank=True)
    source_url = models.URLField(blank=True)
    content_freshness_status = models.CharField(
        max_length=32,
        choices=DriverZoneContentFreshnessStatus.choices,
        default=DriverZoneContentFreshnessStatus.CURRENT,
    )
    content_freshness_note = models.CharField(max_length=300, blank=True)
    content_last_reviewed_at = models.DateTimeField(null=True, blank=True)
    legal_scope = models.CharField(
        max_length=20,
        choices=DriverZoneLegalUpdateScope.choices,
        blank=True,
    )
    legal_impact_level = models.CharField(
        max_length=50,
        choices=DriverZoneLegalImpactLevel.choices,
        blank=True,
    )
    effective_from = models.DateField(null=True, blank=True)
    summary_for_learners = models.CharField(max_length=500, blank=True)
    summary_for_schools = models.CharField(max_length=500, blank=True)
    summary_for_instructors = models.CharField(max_length=500, blank=True)
    summary_for_professional_drivers = models.CharField(max_length=500, blank=True)
    last_verified_at = models.DateTimeField(null=True, blank=True)
    checked_by_name = models.CharField(max_length=150, blank=True)
    checked_by_role = models.CharField(max_length=120, blank=True)
    is_legal_alert = models.BooleanField(default=False)
    legal_alert_title = models.CharField(max_length=150, blank=True)
    legal_alert_summary = models.CharField(max_length=300, blank=True)
    legal_alert_expires_at = models.DateTimeField(null=True, blank=True)
    external_url = models.URLField(blank=True)
    contact_email = models.EmailField(blank=True)
    contact_phone = models.CharField(max_length=40, blank=True)
    city = models.CharField(max_length=120, blank=True)
    license_category = models.CharField(max_length=10, blank=True)
    material_type = models.CharField(
        max_length=32,
        choices=DriverZoneMaterialType.choices,
        blank=True,
    )
    learning_category = models.CharField(
        max_length=40,
        choices=DriverZoneLearningCategory.choices,
        blank=True,
    )
    course_stage = models.CharField(
        max_length=40,
        choices=DriverZoneCourseStage.choices,
        blank=True,
    )
    price_type = models.CharField(
        max_length=20,
        choices=DriverZoneMaterialPriceType.choices,
        blank=True,
    )
    material_difficulty_level = models.CharField(
        max_length=32,
        choices=DriverZoneMaterialDifficultyLevel.choices,
        blank=True,
    )
    estimated_learning_minutes = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )
    learning_goal = models.CharField(max_length=300, blank=True)
    practice_tasks = models.TextField(blank=True)
    recommended_after_problem = models.CharField(max_length=250, blank=True)
    price_amount = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        null=True,
        blank=True,
    )
    price_currency = models.CharField(max_length=3, blank=True)
    purchase_url = models.URLField(blank=True)
    is_drively_intermediated = models.BooleanField(default=False)
    is_premium_included = models.BooleanField(default=False)
    commercial_label = models.CharField(
        max_length=32,
        choices=DriverZoneCommercialLabel.choices,
        blank=True,
    )
    author_role = models.CharField(max_length=120, blank=True)
    author_city = models.CharField(max_length=120, blank=True)
    author_school_name = models.CharField(max_length=150, blank=True)
    author_url = models.URLField(blank=True)
    author_bio = models.CharField(max_length=500, blank=True)
    author_verification_status = models.CharField(
        max_length=40,
        choices=DriverZoneAuthorVerificationStatus.choices,
        blank=True,
    )
    job_offer_type = models.CharField(
        max_length=40,
        choices=DriverZoneJobOfferType.choices,
        blank=True,
    )
    job_contract_type = models.CharField(
        max_length=40,
        choices=DriverZoneJobContractType.choices,
        blank=True,
    )
    job_requirements = models.TextField(blank=True)
    job_responsibilities = models.TextField(blank=True)
    job_work_mode = models.CharField(
        max_length=32,
        choices=DriverZoneJobWorkMode.choices,
        blank=True,
    )
    job_work_system = models.CharField(max_length=120, blank=True)
    job_salary = models.CharField(max_length=120, blank=True)
    job_salary_min = models.PositiveIntegerField(null=True, blank=True)
    job_salary_max = models.PositiveIntegerField(null=True, blank=True)
    job_benefits = models.TextField(blank=True)
    job_application_deadline = models.DateField(null=True, blank=True)
    is_remote_recruitment = models.BooleanField(default=False)
    job_experience_level = models.CharField(
        max_length=40,
        choices=DriverZoneJobExperienceLevel.choices,
        blank=True,
    )
    tags = models.ManyToManyField(
        DriverZoneTag,
        related_name="posts",
        blank=True,
    )
    published_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="reviewed_driver_zone_posts",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    moderation_note = models.CharField(max_length=255, blank=True)
    rejection_reason = models.CharField(
        max_length=40,
        choices=DriverZoneSubmissionRejectionReason.choices,
        blank=True,
    )
    rating_average = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    rating_count = models.PositiveIntegerField(default=0)
    view_count = models.PositiveIntegerField(default=0)
    cta_click_count = models.PositiveIntegerField(default=0)
    report_count = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-published_at", "-created_at")
        indexes = [
            models.Index(
                fields=("status", "kind", "published_at"),
                name="dz_post_state_kind_idx",
            ),
            models.Index(fields=("author", "created_at"), name="dz_post_author_idx"),
            models.Index(fields=("uuid",), name="dz_post_uuid_idx"),
            models.Index(
                fields=("status", "kind", "license_category"),
                name="dz_post_license_idx",
            ),
            models.Index(
                fields=("status", "kind", "content_freshness_status"),
                name="dz_post_fresh_status_idx",
            ),
            models.Index(
                fields=("status", "kind", "content_last_reviewed_at"),
                name="dz_post_content_review_idx",
            ),
            models.Index(fields=("status", "kind", "city"), name="dz_post_city_idx"),
            models.Index(
                fields=("status", "kind", "material_type"),
                name="dz_post_material_type_idx",
            ),
            models.Index(
                fields=("status", "kind", "learning_category"),
                name="dz_post_learning_cat_idx",
            ),
            models.Index(
                fields=("status", "kind", "course_stage"),
                name="dz_post_course_stage_idx",
            ),
            models.Index(
                fields=("status", "kind", "price_type"),
                name="dz_post_price_type_idx",
            ),
            models.Index(
                fields=("status", "kind", "material_difficulty_level"),
                name="dz_post_mat_diff_idx",
            ),
            models.Index(
                fields=("status", "kind", "estimated_learning_minutes"),
                name="dz_post_mat_minutes_idx",
            ),
            models.Index(
                fields=("status", "kind", "commercial_label"),
                name="dz_post_commercial_idx",
            ),
            models.Index(
                fields=("status", "kind", "legal_scope"),
                name="dz_post_legal_scope_idx",
            ),
            models.Index(
                fields=("status", "kind", "legal_impact_level"),
                name="dz_post_legal_impact_idx",
            ),
            models.Index(
                fields=("status", "kind", "effective_from"),
                name="dz_post_effective_idx",
            ),
            models.Index(
                fields=("status", "kind", "is_legal_alert"),
                name="dz_post_legal_alert_idx",
            ),
            models.Index(
                fields=("status", "kind", "legal_alert_expires_at"),
                name="dz_post_alert_exp_idx",
            ),
            models.Index(
                fields=("status", "kind", "employer_verification_status"),
                name="dz_post_emp_status_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_offer_type"),
                name="dz_post_job_type_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_contract_type"),
                name="dz_post_job_contract_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_work_mode"),
                name="dz_post_work_mode_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_experience_level"),
                name="dz_post_exp_level_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_salary_min"),
                name="dz_post_salary_min_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_salary_max"),
                name="dz_post_salary_max_idx",
            ),
            models.Index(
                fields=("status", "kind", "job_application_deadline"),
                name="dz_post_job_deadline_idx",
            ),
            models.Index(
                fields=("status", "kind", "expires_at"),
                name="dz_post_expiry_idx",
            ),
            models.Index(
                fields=("status", "kind", "rating_average"),
                name="dz_post_rating_avg_idx",
            ),
            models.Index(
                fields=("status", "kind", "view_count"),
                name="dz_post_view_count_idx",
            ),
            models.Index(
                fields=("status", "kind", "cta_click_count"),
                name="dz_post_cta_click_idx",
            ),
            models.Index(
                fields=("status", "kind", "is_featured"),
                name="dz_post_featured_idx",
            ),
            models.Index(
                fields=("status", "kind", "report_count"),
                name="dz_post_reports_idx",
            ),
            models.Index(
                fields=("status", "kind", "created_at"),
                name="dz_post_pending_idx",
            ),
        ]

    def __str__(self) -> str:
        return self.title

    def publish(self, *, reviewer=None, published_at=None):
        now = timezone.now()
        self.status = DriverZonePostStatus.PUBLISHED
        self.rejection_reason = ""
        self.reviewed_by = reviewer
        self.reviewed_at = now
        self.published_at = published_at or now
        if self.kind == DriverZonePostKind.JOB_OFFER and not self.expires_at:
            self.expires_at = self.published_at + timedelta(
                days=DRIVER_ZONE_JOB_OFFER_DEFAULT_EXPIRY_DAYS,
            )


class DriverZoneContentReport(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_content_reports",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="content_reports",
        on_delete=models.CASCADE,
    )
    reason = models.CharField(
        max_length=32,
        choices=DriverZoneContentReportReason.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=DriverZoneContentReportStatus.choices,
        default=DriverZoneContentReportStatus.OPEN,
    )
    note = models.CharField(max_length=500, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="resolved_driver_zone_content_reports",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    resolution_note = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_content_report",
            )
        ]
        indexes = [
            models.Index(
                fields=("post", "updated_at"),
                name="dz_content_report_post_idx",
            ),
            models.Index(
                fields=("user", "updated_at"),
                name="dz_content_report_user_idx",
            ),
            models.Index(
                fields=("status", "updated_at"),
                name="dz_content_report_status_idx",
            ),
            models.Index(
                fields=("reason", "updated_at"),
                name="dz_content_report_reason_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} reported {self.post_id}: {self.reason}"


class DriverZoneSavedJobOffer(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="saved_driver_zone_job_offers",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="saved_by_users",
        on_delete=models.CASCADE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_saved_job_offer",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "created_at"),
                name="dz_saved_job_user_idx",
            ),
            models.Index(fields=("post",), name="dz_saved_job_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} saved {self.post_id}"


class DriverZoneSavedEducationalMaterial(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="saved_driver_zone_educational_materials",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="saved_as_educational_material_by_users",
        on_delete=models.CASCADE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_saved_edu_material",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "created_at"),
                name="dz_saved_edu_user_idx",
            ),
            models.Index(fields=("post",), name="dz_saved_edu_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} saved {self.post_id}"


class DriverZoneCompletedEducationalMaterial(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="completed_driver_zone_educational_materials",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="completed_as_educational_material_by_users",
        on_delete=models.CASCADE,
    )
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-completed_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_completed_edu_material",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "completed_at"),
                name="dz_completed_edu_user_idx",
            ),
            models.Index(fields=("post",), name="dz_completed_edu_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} completed {self.post_id}"


class DriverZoneEducationalMaterialRating(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_educational_material_ratings",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="educational_material_ratings",
        on_delete=models.CASCADE,
    )
    value = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_edu_material_rating",
            ),
            models.CheckConstraint(
                condition=models.Q(value__gte=1, value__lte=5),
                name="driver_zone_edu_rating_value_range",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "updated_at"),
                name="dz_edu_rating_user_idx",
            ),
            models.Index(fields=("post",), name="dz_edu_rating_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} rated {self.post_id}: {self.value}"
