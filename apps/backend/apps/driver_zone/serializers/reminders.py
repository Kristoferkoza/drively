from datetime import date, timedelta

from django.utils import timezone
from rest_framework import serializers

from apps.common.date_fields import BoundedDateField
from apps.driver_zone.choices import DriverZoneReminderType
from apps.driver_zone.models import DriverZoneReminder


def add_months(value: date, months: int) -> date:
    month = value.month - 1 + months
    year = value.year + month // 12
    month = month % 12 + 1
    day = min(
        value.day,
        (date(year + int(month == 12), 1 if month == 12 else month + 1, 1) - timedelta(days=1)).day,
    )
    return date(year, month, day)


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
        if completed:
            validated_data["completed_at"] = timezone.now()
            validated_data["is_active"] = False
        return DriverZoneReminder.objects.create(
            user=self.context["request"].user,
            **validated_data,
        )

    def update(self, instance, validated_data):
        completed = validated_data.pop("isCompleted", None)
        due_date = validated_data.get("due_date")
        if due_date and due_date != instance.due_date:
            instance.last_notified_at = None

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if completed is True:
            if instance.repeat_interval_months:
                instance.due_date = add_months(
                    instance.due_date,
                    instance.repeat_interval_months,
                )
                instance.last_notified_at = None
                instance.completed_at = None
                instance.is_active = True
            else:
                instance.completed_at = timezone.now()
                instance.is_active = False
        elif completed is False:
            instance.completed_at = None
            instance.is_active = True

        instance.save()
        return instance


class DriverZoneReminderListSerializer(serializers.Serializer):
    items = DriverZoneReminderSerializer(many=True)
