from rest_framework import serializers

from apps.driver_zone.choices import DriverZonePostKind

from .common import DriverZoneFilterOptionSerializer


class DriverZoneEducationalMaterialRatingSerializer(serializers.Serializer):
    value = serializers.IntegerField(min_value=1, max_value=5)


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
    authorVerificationStatuses = DriverZoneFilterOptionSerializer(
        source="author_verification_statuses",
        many=True,
    )
    publishedAtRanges = DriverZoneFilterOptionSerializer(
        source="published_at_ranges",
        many=True,
    )
    effectiveFromRanges = DriverZoneFilterOptionSerializer(
        source="effective_from_ranges",
        many=True,
    )
    lastVerifiedAtRanges = DriverZoneFilterOptionSerializer(
        source="last_verified_at_ranges",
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


class DriverZoneSubmissionLimitStatusSerializer(serializers.Serializer):
    kind = serializers.CharField()
    kindLabel = serializers.CharField(source="kind_label")
    trustLevel = serializers.CharField(source="trust_level")
    trustLevelLabel = serializers.CharField(source="trust_level_label")
    dailyLimit = serializers.IntegerField(source="daily_limit")
    dailyUsed = serializers.IntegerField(source="daily_used")
    monthlyLimit = serializers.IntegerField(source="monthly_limit")
    monthlyUsed = serializers.IntegerField(source="monthly_used")
    cooldownSeconds = serializers.IntegerField(source="cooldown_seconds")
    cooldownRemainingSeconds = serializers.IntegerField(
        source="cooldown_remaining_seconds",
    )
    canSubmit = serializers.BooleanField(source="can_submit")
    blockingReason = serializers.CharField(source="blocking_reason")


class DriverZoneSubmissionLimitStatusListSerializer(serializers.Serializer):
    items = DriverZoneSubmissionLimitStatusSerializer(many=True)


def get_driver_zone_kind_payload():
    return [{"value": kind.value, "label": kind.label} for kind in DriverZonePostKind]
