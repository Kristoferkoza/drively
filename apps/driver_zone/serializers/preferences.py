from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneJobOfferType,
    DriverZoneLearningCategory,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZoneUserPreference


def _choice_values(choice_class) -> set[str]:
    return {value for value, _label in choice_class.choices}


def _normalize_string_list(
    value: list[str],
    *,
    allowed_values: set[str] | None = None,
) -> list[str]:
    normalized: list[str] = []
    for item in value:
        if not isinstance(item, str):
            raise serializers.ValidationError("Lista może zawierać tylko tekstowe wartości.")
        item = item.strip()
        if not item or item in normalized:
            continue
        if allowed_values is not None and item not in allowed_values:
            raise serializers.ValidationError(f"Nieobsługiwana wartość: {item}.")
        normalized.append(item)
    return normalized


class DriverZoneUserPreferenceSerializer(serializers.ModelSerializer):
    courseStage = serializers.ChoiceField(
        source="course_stage",
        choices=DriverZoneCourseStage.choices,
        allow_blank=True,
        required=False,
    )
    licenseCategories = serializers.ListField(
        source="license_categories",
        child=serializers.CharField(max_length=10),
        required=False,
        allow_empty=True,
    )
    learningCategories = serializers.ListField(
        source="learning_categories",
        child=serializers.ChoiceField(choices=DriverZoneLearningCategory.choices),
        required=False,
        allow_empty=True,
    )
    jobOfferTypes = serializers.ListField(
        source="job_offer_types",
        child=serializers.ChoiceField(choices=DriverZoneJobOfferType.choices),
        required=False,
        allow_empty=True,
    )
    notifyAboutRecommendations = serializers.BooleanField(
        source="notify_about_recommendations",
        required=False,
    )
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = DriverZoneUserPreference
        fields = (
            "uuid",
            "city",
            "courseStage",
            "licenseCategories",
            "topics",
            "learningCategories",
            "jobOfferTypes",
            "notifyAboutRecommendations",
            "createdAt",
            "updatedAt",
        )
        read_only_fields = ("uuid", "createdAt", "updatedAt")

    def validate_city(self, value: str) -> str:
        return value.strip()

    def validate_licenseCategories(self, value: list[str]) -> list[str]:
        return _normalize_string_list(value)

    def validate_topics(self, value: list[str]) -> list[str]:
        return _normalize_string_list(
            value,
            allowed_values=_choice_values(DriverZonePreferenceTopic),
        )

    def validate_learningCategories(self, value: list[str]) -> list[str]:
        return _normalize_string_list(
            value,
            allowed_values=_choice_values(DriverZoneLearningCategory),
        )

    def validate_jobOfferTypes(self, value: list[str]) -> list[str]:
        return _normalize_string_list(
            value,
            allowed_values=_choice_values(DriverZoneJobOfferType),
        )
