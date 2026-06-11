from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneCommercialLabel,
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneCourseStage,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZoneModerationAction,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
    DriverZoneTag,
)
from apps.driver_zone.validators import validate_driver_zone_submission_policy
from apps.payments.entitlements import user_has_driver_zone_material_access


class DriverZoneSubmissionTagMixin:
    def validate_tags(self, value):
        if not value:
            return []

        existing_slugs = set(
            DriverZoneTag.objects.filter(slug__in=value).values_list(
                "slug",
                flat=True,
            )
        )
        missing_slugs = [slug for slug in value if slug not in existing_slugs]
        if missing_slugs:
            raise serializers.ValidationError("Wybierz istniejące tagi wpisu.")

        return value


class DriverZoneEducationalMaterialSubmissionSerializer(
    DriverZoneSubmissionTagMixin,
    serializers.Serializer,
):
    title = serializers.CharField(max_length=180, trim_whitespace=True)
    excerpt = serializers.CharField(max_length=280, trim_whitespace=True)
    content = serializers.CharField(trim_whitespace=True)
    authorName = serializers.CharField(
        source="author_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    organizationName = serializers.CharField(
        source="organization_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    externalUrl = serializers.URLField(
        source="external_url",
        allow_blank=True,
        required=False,
    )
    city = serializers.CharField(
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        max_length=10,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    materialType = serializers.ChoiceField(
        source="material_type",
        choices=DriverZoneMaterialType.choices,
    )
    learningCategory = serializers.ChoiceField(
        source="learning_category",
        choices=DriverZoneLearningCategory.choices,
    )
    courseStage = serializers.ChoiceField(
        source="course_stage",
        choices=DriverZoneCourseStage.choices,
    )
    priceType = serializers.ChoiceField(
        source="price_type",
        choices=DriverZoneMaterialPriceType.choices,
    )
    materialDifficultyLevel = serializers.ChoiceField(
        source="material_difficulty_level",
        choices=DriverZoneMaterialDifficultyLevel.choices,
    )
    estimatedLearningMinutes = serializers.IntegerField(
        source="estimated_learning_minutes",
        min_value=5,
        max_value=600,
    )
    learningGoal = serializers.CharField(
        source="learning_goal",
        max_length=300,
        trim_whitespace=True,
    )
    practiceTasks = serializers.CharField(
        source="practice_tasks",
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    recommendedAfterProblem = serializers.CharField(
        source="recommended_after_problem",
        max_length=250,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    priceAmount = serializers.DecimalField(
        source="price_amount",
        max_digits=8,
        decimal_places=2,
        allow_null=True,
        required=False,
    )
    priceCurrency = serializers.CharField(
        source="price_currency",
        max_length=3,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    purchaseUrl = serializers.URLField(
        source="purchase_url",
        allow_blank=True,
        required=False,
    )
    isDrivelyIntermediated = serializers.BooleanField(
        source="is_drively_intermediated",
        required=False,
    )
    commercialLabel = serializers.ChoiceField(
        source="commercial_label",
        choices=DriverZoneCommercialLabel.choices,
        allow_blank=True,
        required=False,
    )
    authorRole = serializers.CharField(
        source="author_role",
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorCity = serializers.CharField(
        source="author_city",
        max_length=120,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorSchoolName = serializers.CharField(
        source="author_school_name",
        max_length=150,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    authorUrl = serializers.URLField(
        source="author_url",
        allow_blank=True,
        required=False,
    )
    authorBio = serializers.CharField(
        source="author_bio",
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    tags = serializers.ListField(
        child=serializers.SlugField(max_length=80),
        allow_empty=True,
        required=False,
    )

    def validate_title(self, value):
        if len(value) < 5:
            raise serializers.ValidationError("Tytuł musi mieć co najmniej 5 znaków.")
        return value

    def validate_excerpt(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Krótki opis musi mieć co najmniej 20 znaków."
            )
        return value

    def validate_content(self, value):
        if len(value) < 80:
            raise serializers.ValidationError(
                "Opis materiału musi mieć co najmniej 80 znaków."
            )
        return value

    def validate_learning_goal(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Cel materiału musi mieć co najmniej 20 znaków."
            )
        return value

    def validate(self, attrs):
        price_type = attrs.get("price_type")
        price_amount = attrs.get("price_amount")
        purchase_url = attrs.get("purchase_url", "")

        price_currency = attrs.get("price_currency", "").upper()

        if price_type == DriverZoneMaterialPriceType.FREE:
            attrs["price_amount"] = None
            attrs["price_currency"] = price_currency or "PLN"
            attrs["purchase_url"] = purchase_url
        elif price_amount is None:
            raise serializers.ValidationError(
                {"priceAmount": ["Podaj cenę materiału płatnego albo freemium."]}
            )
        else:
            attrs["price_currency"] = price_currency or "PLN"

        validate_driver_zone_submission_policy(
            text_fields=[
                ("title", "Tytuł", attrs.get("title", "")),
                ("excerpt", "Krótki opis", attrs.get("excerpt", "")),
                ("content", "Pełniejszy opis materiału", attrs.get("content", "")),
                ("learningGoal", "Cel materiału", attrs.get("learning_goal", "")),
                ("practiceTasks", "Zadania po materiale", attrs.get("practice_tasks", "")),
                (
                    "recommendedAfterProblem",
                    "Polecaj po problemie",
                    attrs.get("recommended_after_problem", ""),
                ),
                ("authorBio", "Bio autora", attrs.get("author_bio", "")),
            ],
            url_fields=[
                ("externalUrl", "Link do materiału", attrs.get("external_url", "")),
                ("purchaseUrl", "Link do zakupu lub oferty", purchase_url),
                ("authorUrl", "Link do autora", attrs.get("author_url", "")),
            ],
        )

        return attrs


class DriverZoneJobOfferSubmissionSerializer(
    DriverZoneSubmissionTagMixin,
    serializers.Serializer,
):
    title = serializers.CharField(max_length=180, trim_whitespace=True)
    excerpt = serializers.CharField(max_length=280, trim_whitespace=True)
    content = serializers.CharField(trim_whitespace=True)
    organizationName = serializers.CharField(
        source="organization_name",
        max_length=150,
        min_length=2,
        trim_whitespace=True,
        error_messages={
            "min_length": "Podaj nazwę firmy publikującej ofertę.",
        },
    )
    externalUrl = serializers.URLField(
        source="external_url",
        allow_blank=True,
        required=False,
    )
    employerDescription = serializers.CharField(
        source="employer_description",
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    employerWebsiteUrl = serializers.URLField(
        source="employer_website_url",
        allow_blank=True,
        required=False,
    )
    contactEmail = serializers.EmailField(
        source="contact_email",
        allow_blank=True,
        required=False,
    )
    contactPhone = serializers.CharField(
        source="contact_phone",
        max_length=40,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    city = serializers.CharField(
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={"min_length": "Podaj lokalizację oferty."},
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        max_length=10,
        min_length=1,
        trim_whitespace=True,
        error_messages={
            "blank": "Podaj wymaganą kategorię prawa jazdy.",
            "min_length": "Podaj wymaganą kategorię prawa jazdy.",
        },
    )
    jobOfferType = serializers.ChoiceField(
        source="job_offer_type",
        choices=DriverZoneJobOfferType.choices,
    )
    jobContractType = serializers.ChoiceField(
        source="job_contract_type",
        choices=DriverZoneJobContractType.choices,
    )
    jobRequirements = serializers.CharField(
        source="job_requirements",
        min_length=20,
        trim_whitespace=True,
        error_messages={"min_length": "Wymagania muszą mieć co najmniej 20 znaków."},
    )
    jobResponsibilities = serializers.CharField(
        source="job_responsibilities",
        min_length=20,
        trim_whitespace=True,
        error_messages={"min_length": "Obowiązki muszą mieć co najmniej 20 znaków."},
    )
    jobWorkMode = serializers.ChoiceField(
        source="job_work_mode",
        choices=DriverZoneJobWorkMode.choices,
    )
    jobWorkSystem = serializers.CharField(
        source="job_work_system",
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={"min_length": "Podaj system albo harmonogram pracy."},
    )
    jobSalary = serializers.CharField(
        source="job_salary",
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={
            "min_length": "Podaj wynagrodzenie albo wpisz, że nie podano.",
        },
    )
    jobSalaryMin = serializers.IntegerField(
        source="job_salary_min",
        min_value=0,
        allow_null=True,
        required=False,
    )
    jobSalaryMax = serializers.IntegerField(
        source="job_salary_max",
        min_value=0,
        allow_null=True,
        required=False,
    )
    jobBenefits = serializers.CharField(
        source="job_benefits",
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    jobApplicationDeadline = serializers.DateField(
        source="job_application_deadline",
        allow_null=True,
        required=False,
    )
    isRemoteRecruitment = serializers.BooleanField(
        source="is_remote_recruitment",
        required=False,
    )
    jobExperienceLevel = serializers.ChoiceField(
        source="job_experience_level",
        choices=DriverZoneJobExperienceLevel.choices,
    )
    tags = serializers.ListField(
        child=serializers.SlugField(max_length=80),
        allow_empty=True,
        required=False,
    )

    def validate_title(self, value):
        if len(value) < 5:
            raise serializers.ValidationError("Tytuł musi mieć co najmniej 5 znaków.")
        return value

    def validate_excerpt(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Krótki opis musi mieć co najmniej 20 znaków."
            )
        return value

    def validate_content(self, value):
        if len(value) < 80:
            raise serializers.ValidationError(
                "Opis oferty musi mieć co najmniej 80 znaków."
            )
        return value

    def validate(self, attrs):
        if not (
            attrs.get("external_url")
            or attrs.get("contact_email")
            or attrs.get("contact_phone")
        ):
            raise serializers.ValidationError(
                {
                    "nonFieldErrors": [
                        "Podaj przynajmniej jedną metodę kontaktu do rekrutacji."
                    ]
                }
            )

        salary_min = attrs.get("job_salary_min")
        salary_max = attrs.get("job_salary_max")
        if (salary_min is None) != (salary_max is None):
            raise serializers.ValidationError(
                {
                    "jobSalaryMax": [
                        "Podaj obie granice wynagrodzenia albo zostaw obie puste."
                    ]
                }
            )

        if (
            salary_min is not None
            and salary_max is not None
            and salary_min > salary_max
        ):
            raise serializers.ValidationError(
                {
                    "jobSalaryMax": [
                        "Górna granica wynagrodzenia nie może być niższa od dolnej."
                    ]
                }
            )

        application_deadline = attrs.get("job_application_deadline")
        if application_deadline and application_deadline < timezone.localdate():
            raise serializers.ValidationError(
                {
                    "jobApplicationDeadline": [
                        "Termin aplikowania nie może być z przeszłości."
                    ]
                }
            )

        validate_driver_zone_submission_policy(
            text_fields=[
                ("title", "Tytuł", attrs.get("title", "")),
                ("excerpt", "Krótki opis", attrs.get("excerpt", "")),
                ("content", "Opis oferty", attrs.get("content", "")),
                (
                    "employerDescription",
                    "Krótki opis pracodawcy",
                    attrs.get("employer_description", ""),
                ),
                ("jobRequirements", "Wymagania", attrs.get("job_requirements", "")),
                (
                    "jobResponsibilities",
                    "Obowiązki",
                    attrs.get("job_responsibilities", ""),
                ),
                ("jobBenefits", "Benefity i wsparcie", attrs.get("job_benefits", "")),
            ],
            url_fields=[
                (
                    "employerWebsiteUrl",
                    "Strona firmy",
                    attrs.get("employer_website_url", ""),
                ),
                ("externalUrl", "Link do aplikowania", attrs.get("external_url", "")),
            ],
        )

        return attrs


class DriverZoneSubmissionModerationSerializer(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=DriverZoneSubmissionModerationAction.choices,
    )
    rejectionReason = serializers.ChoiceField(
        source="rejection_reason",
        choices=DriverZoneSubmissionRejectionReason.choices,
        allow_blank=True,
        required=False,
    )
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )

    def validate(self, attrs):
        action = attrs.get("action")
        rejection_reason = attrs.get("rejection_reason", "")
        note = attrs.get("note", "")

        if (
            action == DriverZoneSubmissionModerationAction.REJECT
            and not rejection_reason
        ):
            raise serializers.ValidationError(
                {"rejectionReason": ["Wybierz powód odrzucenia zgłoszenia."]}
            )

        if (
            action == DriverZoneSubmissionModerationAction.REQUEST_CHANGES
            and not note
        ):
            raise serializers.ValidationError(
                {"note": ["Napisz, co autor powinien poprawić przed ponowną publikacją."]}
            )

        if action in (
            DriverZoneSubmissionModerationAction.PUBLISH,
            DriverZoneSubmissionModerationAction.REQUEST_CHANGES,
        ):
            attrs["rejection_reason"] = ""

        return attrs


class DriverZoneContentReportSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=DriverZoneContentReportReason.choices)
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )


class DriverZoneContentReportResponseSerializer(serializers.Serializer):
    isReportedByMe = serializers.BooleanField()
    reportCount = serializers.IntegerField(min_value=0)
    wasAutoHidden = serializers.BooleanField()


class DriverZoneModerationResolveSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=DriverZoneModerationAction.choices)
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )


class DriverZoneModerationReportSerializer(serializers.ModelSerializer):
    userEmail = serializers.EmailField(source="user.email")
    reasonLabel = serializers.CharField(source="get_reason_display")
    statusLabel = serializers.CharField(source="get_status_display")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = DriverZoneContentReport
        fields = (
            "reason",
            "reasonLabel",
            "status",
            "statusLabel",
            "note",
            "userEmail",
            "createdAt",
            "updatedAt",
        )


class DriverZoneModerationPostSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    statusLabel = serializers.CharField(source="get_status_display")
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(
        source="organization_name",
        allow_blank=True,
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        allow_blank=True,
    )
    reportCount = serializers.IntegerField(source="report_count")
    viewCount = serializers.IntegerField(source="view_count")
    ctaClickCount = serializers.IntegerField(source="cta_click_count")
    moderationNote = serializers.CharField(source="moderation_note", allow_blank=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)
    updatedAt = serializers.DateTimeField(source="updated_at")
    latestReports = serializers.SerializerMethodField()

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "status",
            "statusLabel",
            "title",
            "excerpt",
            "authorName",
            "organizationName",
            "city",
            "licenseCategory",
            "reportCount",
            "viewCount",
            "ctaClickCount",
            "moderationNote",
            "publishedAt",
            "updatedAt",
            "latestReports",
        )

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"

    def get_latestReports(self, post):
        reports = (
            post.content_reports.filter(status=DriverZoneContentReportStatus.OPEN)
            .select_related("user")
            .order_by("-updated_at")[:5]
        )
        return DriverZoneModerationReportSerializer(reports, many=True).data


class DriverZoneModerationQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationPostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZoneModerationSubmissionSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    statusLabel = serializers.CharField(source="get_status_display")
    authorName = serializers.SerializerMethodField()
    authorEmail = serializers.SerializerMethodField()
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
    moderationNote = serializers.CharField(source="moderation_note", allow_blank=True)
    rejectionReason = serializers.CharField(
        source="rejection_reason",
        allow_blank=True,
    )
    rejectionReasonLabel = serializers.SerializerMethodField()
    viewCount = serializers.IntegerField(source="view_count")
    ctaClickCount = serializers.IntegerField(source="cta_click_count")
    tags = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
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
            "employerVerificationStatus",
            "employerVerificationStatusLabel",
            "employerDescription",
            "employerWebsiteUrl",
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
            "moderationNote",
            "rejectionReason",
            "rejectionReasonLabel",
            "viewCount",
            "ctaClickCount",
            "tags",
            "createdAt",
            "updatedAt",
        )

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"

    def get_authorEmail(self, post):
        if post.author_id:
            return post.author.email

        return ""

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
        return (
            post.get_job_experience_level_display()
            if post.job_experience_level
            else ""
        )

    def get_rejectionReasonLabel(self, post):
        return post.get_rejection_reason_display() if post.rejection_reason else ""

    def get_tags(self, post):
        return [
            {"value": tag.slug, "label": tag.label} for tag in post.tags.all()
        ]


class DriverZoneModerationSubmissionQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationSubmissionSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZoneUserSubmissionQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationSubmissionSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZoneSubmissionModerationResponseSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    status = serializers.CharField()
    statusLabel = serializers.CharField()
    rejectionReason = serializers.CharField(allow_blank=True)
    rejectionReasonLabel = serializers.CharField(allow_blank=True)


class DriverZoneEducationalMaterialRatingSerializer(serializers.Serializer):
    value = serializers.IntegerField(min_value=1, max_value=5)


class DriverZoneFilterOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class DriverZoneTagSerializer(serializers.Serializer):
    value = serializers.CharField(source="slug")
    label = serializers.CharField()


def get_material_duration_range_label(minutes):
    if minutes is None:
        return ""

    if minutes <= 15:
        return "do 15 min"

    if minutes <= 30:
        return "15-30 min"

    if minutes <= 60:
        return "30-60 min"

    return "powyżej 60 min"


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


class DriverZonePostKindSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class DriverZonePostKindListSerializer(serializers.Serializer):
    items = DriverZonePostKindSerializer(many=True)


class DriverZonePostFilterOptionsSerializer(serializers.Serializer):
    licenseCategories = DriverZoneFilterOptionSerializer(
        source="license_categories",
        many=True,
    )
    cities = DriverZoneFilterOptionSerializer(many=True)
    materialTypes = DriverZoneFilterOptionSerializer(
        source="material_types",
        many=True,
    )
    learningCategories = DriverZoneFilterOptionSerializer(
        source="learning_categories",
        many=True,
    )
    courseStages = DriverZoneFilterOptionSerializer(
        source="course_stages",
        many=True,
    )
    priceTypes = DriverZoneFilterOptionSerializer(
        source="price_types",
        many=True,
    )
    materialDifficultyLevels = DriverZoneFilterOptionSerializer(
        source="material_difficulty_levels",
        many=True,
    )
    materialDurationRanges = DriverZoneFilterOptionSerializer(
        source="material_duration_ranges",
        many=True,
    )
    legalScopes = DriverZoneFilterOptionSerializer(
        source="legal_scopes",
        many=True,
    )
    legalImpactLevels = DriverZoneFilterOptionSerializer(
        source="legal_impact_levels",
        many=True,
    )
    contentFreshnessStatuses = DriverZoneFilterOptionSerializer(
        source="content_freshness_statuses",
        many=True,
    )
    employerVerificationStatuses = DriverZoneFilterOptionSerializer(
        source="employer_verification_statuses",
        many=True,
    )
    jobOfferTypes = DriverZoneFilterOptionSerializer(
        source="job_offer_types",
        many=True,
    )
    jobContractTypes = DriverZoneFilterOptionSerializer(
        source="job_contract_types",
        many=True,
    )
    jobWorkModes = DriverZoneFilterOptionSerializer(
        source="job_work_modes",
        many=True,
    )
    jobExperienceLevels = DriverZoneFilterOptionSerializer(
        source="job_experience_levels",
        many=True,
    )
    jobSalaryRanges = DriverZoneFilterOptionSerializer(
        source="job_salary_ranges",
        many=True,
    )
    tags = DriverZoneFilterOptionSerializer(many=True)


def get_driver_zone_kind_payload():
    return [{"value": kind.value, "label": kind.label} for kind in DriverZonePostKind]


class DriverZoneModerationStatsBreakdownItemSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class DriverZoneModerationStatsMostReportedPostSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    title = serializers.CharField()
    kind = serializers.CharField()
    kindLabel = serializers.CharField(source="kind_label")
    reportCount = serializers.IntegerField(source="report_count", min_value=0)


class DriverZoneModerationStatsSerializer(serializers.Serializer):
    pendingSubmissionsCount = serializers.IntegerField(
        source="pending_submissions_count",
        min_value=0,
    )
    changesRequestedCount = serializers.IntegerField(
        source="changes_requested_count",
        min_value=0,
    )
    reportedPostsCount = serializers.IntegerField(
        source="reported_posts_count",
        min_value=0,
    )
    openReportsCount = serializers.IntegerField(
        source="open_reports_count",
        min_value=0,
    )
    publishedLast7DaysCount = serializers.IntegerField(
        source="published_last_7_days_count",
        min_value=0,
    )
    rejectedLast7DaysCount = serializers.IntegerField(
        source="rejected_last_7_days_count",
        min_value=0,
    )
    archivedLast7DaysCount = serializers.IntegerField(
        source="archived_last_7_days_count",
        min_value=0,
    )
    averageReviewHours = serializers.FloatField(
        source="average_review_hours",
        allow_null=True,
    )
    oldestPendingSubmissionCreatedAt = serializers.DateTimeField(
        source="oldest_pending_submission_created_at",
        allow_null=True,
    )
    mostReportedPost = serializers.SerializerMethodField()
    pendingByKind = DriverZoneModerationStatsBreakdownItemSerializer(
        source="pending_by_kind",
        many=True,
    )
    rejectionReasons = DriverZoneModerationStatsBreakdownItemSerializer(
        source="rejection_reasons",
        many=True,
    )

    def get_mostReportedPost(self, stats):
        if not stats.most_reported_post:
            return None

        return DriverZoneModerationStatsMostReportedPostSerializer(
            stats.most_reported_post,
        ).data
