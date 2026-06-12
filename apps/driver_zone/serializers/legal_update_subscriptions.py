from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
)
from apps.driver_zone.models import DriverZoneLegalUpdateSubscription

LEGAL_UPDATE_SUBSCRIPTION_FILTER_FIELDS = (
    "city",
    "license_category",
    "legal_scope",
    "legal_impact_level",
    "important_only",
)


class DriverZoneLegalUpdateSubscriptionSerializer(serializers.ModelSerializer):
    licenseCategory = serializers.CharField(
        source="license_category",
        required=False,
        allow_blank=True,
    )
    legalScope = serializers.ChoiceField(
        source="legal_scope",
        choices=DriverZoneLegalUpdateScope.choices,
        required=False,
        allow_blank=True,
    )
    legalImpactLevel = serializers.ChoiceField(
        source="legal_impact_level",
        choices=DriverZoneLegalImpactLevel.choices,
        required=False,
        allow_blank=True,
    )
    importantOnly = serializers.BooleanField(source="important_only", required=False)
    isActive = serializers.BooleanField(source="is_active", required=False)
    lastNotifiedAt = serializers.DateTimeField(
        source="last_notified_at",
        read_only=True,
    )
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = DriverZoneLegalUpdateSubscription
        fields = (
            "uuid",
            "name",
            "city",
            "licenseCategory",
            "legalScope",
            "legalImpactLevel",
            "importantOnly",
            "isActive",
            "lastNotifiedAt",
            "createdAt",
            "updatedAt",
        )
        read_only_fields = ("uuid", "lastNotifiedAt", "createdAt", "updatedAt")

    def validate_name(self, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise serializers.ValidationError("Podaj nazwę powiadomienia.")
        return normalized

    def validate_city(self, value: str) -> str:
        return value.strip()

    def validate_licenseCategory(self, value: str) -> str:
        return value.strip().upper()

    def validate(self, attrs):
        data = {**getattr(self.instance, "__dict__", {}), **attrs}
        has_filter = any(
            data.get(field)
            for field in LEGAL_UPDATE_SUBSCRIPTION_FILTER_FIELDS
        )
        if not has_filter:
            raise serializers.ValidationError(
                {
                    "nonFieldErrors": [
                        "Wybierz co najmniej jeden warunek powiadomienia "
                        "o zmianach prawnych."
                    ]
                }
            )

        user = self.context["request"].user
        name = attrs.get("name", getattr(self.instance, "name", ""))
        duplicate_subscription = DriverZoneLegalUpdateSubscription.objects.filter(
            user=user,
            name=name,
        )
        if self.instance:
            duplicate_subscription = duplicate_subscription.exclude(pk=self.instance.pk)
        if duplicate_subscription.exists():
            raise serializers.ValidationError(
                {
                    "name": [
                        "Masz już powiadomienie o zmianach prawnych "
                        "o takiej nazwie."
                    ]
                }
            )

        return attrs

    def create(self, validated_data):
        return DriverZoneLegalUpdateSubscription.objects.create(
            user=self.context["request"].user,
            **validated_data,
        )


class DriverZoneLegalUpdateSubscriptionListSerializer(serializers.Serializer):
    items = DriverZoneLegalUpdateSubscriptionSerializer(many=True)
