from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
)
from apps.driver_zone.models import DriverZoneJobAlert

JOB_ALERT_FILTER_FIELDS = (
    "city",
    "license_category",
    "job_offer_type",
    "job_contract_type",
    "job_work_mode",
    "job_experience_level",
)


class DriverZoneJobAlertSerializer(serializers.ModelSerializer):
    licenseCategory = serializers.CharField(
        source="license_category",
        required=False,
        allow_blank=True,
    )
    jobOfferType = serializers.ChoiceField(
        source="job_offer_type",
        choices=DriverZoneJobOfferType.choices,
        required=False,
        allow_blank=True,
    )
    jobContractType = serializers.ChoiceField(
        source="job_contract_type",
        choices=DriverZoneJobContractType.choices,
        required=False,
        allow_blank=True,
    )
    jobWorkMode = serializers.ChoiceField(
        source="job_work_mode",
        choices=DriverZoneJobWorkMode.choices,
        required=False,
        allow_blank=True,
    )
    jobExperienceLevel = serializers.ChoiceField(
        source="job_experience_level",
        choices=DriverZoneJobExperienceLevel.choices,
        required=False,
        allow_blank=True,
    )
    isActive = serializers.BooleanField(source="is_active", required=False)
    lastNotifiedAt = serializers.DateTimeField(source="last_notified_at", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = DriverZoneJobAlert
        fields = (
            "uuid",
            "name",
            "city",
            "licenseCategory",
            "jobOfferType",
            "jobContractType",
            "jobWorkMode",
            "jobExperienceLevel",
            "isActive",
            "lastNotifiedAt",
            "createdAt",
            "updatedAt",
        )
        read_only_fields = ("uuid", "lastNotifiedAt", "createdAt", "updatedAt")

    def validate_name(self, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise serializers.ValidationError("Podaj nazwę alertu.")
        return normalized

    def validate_city(self, value: str) -> str:
        return value.strip()

    def validate_licenseCategory(self, value: str) -> str:
        return value.strip().upper()

    def validate(self, attrs):
        data = {**getattr(self.instance, "__dict__", {}), **attrs}
        if not any(str(data.get(field, "")).strip() for field in JOB_ALERT_FILTER_FIELDS):
            raise serializers.ValidationError(
                {
                    "nonFieldErrors": [
                        "Wybierz co najmniej jeden warunek alertu ofert pracy."
                    ]
                }
            )

        user = self.context["request"].user
        name = attrs.get("name", getattr(self.instance, "name", ""))
        duplicate_alert = DriverZoneJobAlert.objects.filter(user=user, name=name)
        if self.instance:
            duplicate_alert = duplicate_alert.exclude(pk=self.instance.pk)
        if duplicate_alert.exists():
            raise serializers.ValidationError(
                {"name": ["Masz już alert ofert pracy o takiej nazwie."]}
            )

        return attrs

    def create(self, validated_data):
        return DriverZoneJobAlert.objects.create(
            user=self.context["request"].user,
            **validated_data,
        )


class DriverZoneJobAlertListSerializer(serializers.Serializer):
    items = DriverZoneJobAlertSerializer(many=True)
