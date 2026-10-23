from rest_framework import serializers

from apps.common.date_fields import BoundedDateField
from apps.driver_zone.choices import DriverZoneReminderType
from apps.driver_zone.models import DriverZoneReminder
from apps.driver_zone.services.reminders import (
    create_driver_zone_reminder,
    update_driver_zone_reminder,
)


class DriverZoneReminderSerializer(serializers.ModelSerializer):
    reminderType = serializers.ChoiceField(
        source="reminder_type",
        choices=DriverZoneReminderType.choices,
        required=False,
    )
    dueDate = BoundedDateField(source="due_date")
    notifyDaysBefore = serializers.IntegerField(
        source="notify_days_before",
        min_value=0,
        max_value=60,
        required=False,
    )
    repeatIntervalMonths = serializers.IntegerField(
        source="repeat_interval_months",
        min_value=1,
        max_value=36,
        allow_null=True,
        required=False,
    )
    isActive = serializers.BooleanField(source="is_active", required=False)
    isCompleted = serializers.BooleanField(write_only=True, required=False)
    completedAt = serializers.DateTimeField(source="completed_at", read_only=True)
    lastNotifiedAt = serializers.DateTimeField(source="last_notified_at", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = DriverZoneReminder
        fields = (
            "uuid",
            "title",
            "reminderType",
            "dueDate",
            "notifyDaysBefore",
            "repeatIntervalMonths",
            "note",
            "isActive",
            "isCompleted",
            "completedAt",
            "lastNotifiedAt",
            "createdAt",
            "updatedAt",
        )
        read_only_fields = (
            "uuid",
            "completedAt",
            "lastNotifiedAt",
            "createdAt",
            "updatedAt",
        )

    def validate_title(self, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise serializers.ValidationError("Podaj nazwę przypomnienia.", code="title_required")
        return normalized

    def validate_note(self, value: str) -> str:
        return value.strip()

    def validate(self, attrs):
        user = self.context["request"].user
        title = attrs.get("title", getattr(self.instance, "title", ""))
        duplicate_reminder = DriverZoneReminder.objects.filter(user=user, title=title)
        if self.instance:
            duplicate_reminder = duplicate_reminder.exclude(pk=self.instance.pk)
        if duplicate_reminder.exists():
            raise serializers.ValidationError(
                {"title": ["Masz już przypomnienie o takiej nazwie."]}, code="title_taken"
            )
        return attrs

    def create(self, validated_data):
        completed = validated_data.pop("isCompleted", False)
        return create_driver_zone_reminder(
            user=self.context["request"].user,
            completed=completed,
            data=validated_data,
        )

    def update(self, instance, validated_data):
        completed = validated_data.pop("isCompleted", None)
        return update_driver_zone_reminder(
            reminder=instance,
            completed=completed,
            data=validated_data,
        )


class DriverZoneReminderListSerializer(serializers.Serializer):
    items = DriverZoneReminderSerializer(many=True)
