from django.utils import timezone
from rest_framework import serializers

from apps.users.legal import CURRENT_ACCOUNT_MARKETING_CONSENT_VERSION
from apps.users.models import (
    UserNotification,
    UserNotificationDeliveryChannel,
    UserNotificationPreferences,
)


class NotificationPreferencesSerializer(serializers.ModelSerializer):
    lessonReminders = serializers.BooleanField(source="lesson_reminders")
    examReminders = serializers.BooleanField(source="exam_reminders")
    progressUpdates = serializers.BooleanField(source="progress_updates")
    showLearningSection = serializers.BooleanField(source="show_learning_section")

    class Meta:
        model = UserNotificationPreferences
        fields = (
            "email",
            "push",
            "sms",
            "lessonReminders",
            "examReminders",
            "progressUpdates",
            "marketing",
            "showLearningSection",
        )

    def update(self, instance, validated_data):
        """Stamp when marketing consent changed, not only that it did.

        A boolean flip does not demonstrate consent (QA-MAIL-004, art.
        7(1)/7(3) GDPR): the moment and the checkbox text have to survive it
        too, on both directions, or an audit finds only the current state.
        """
        if "marketing" in validated_data and validated_data["marketing"] != instance.marketing:
            now = timezone.now()
            if validated_data["marketing"]:
                instance.marketing_consent_at = now
                instance.marketing_consent_version = CURRENT_ACCOUNT_MARKETING_CONSENT_VERSION
                instance.marketing_consent_withdrawn_at = None
            else:
                instance.marketing_consent_withdrawn_at = now
        return super().update(instance, validated_data)


class UserNotificationSerializer(serializers.ModelSerializer):
    """Serialize one platform inbox notification for the authenticated user."""

    read = serializers.BooleanField(read_only=True)
    schoolName = serializers.CharField(source="school_name", allow_blank=True)
    actionUrl = serializers.CharField(source="action_url", allow_blank=True)
    actionLabel = serializers.CharField(source="action_label", allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at")
    deliveredChannels = serializers.SerializerMethodField()

    class Meta:
        model = UserNotification
        fields = (
            "uuid",
            "type",
            "title",
            "message",
            "status",
            "priority",
            "read",
            "schoolName",
            "actionUrl",
            "actionLabel",
            "createdAt",
            "deliveredChannels",
        )

    def get_deliveredChannels(self, obj) -> list[str]:
        channels = [delivery.channel for delivery in obj.deliveries.all() if delivery.channel]
        if UserNotificationDeliveryChannel.PLATFORM not in channels:
            channels.append(UserNotificationDeliveryChannel.PLATFORM)
        return channels


class UserNotificationListResponseSerializer(serializers.Serializer):
    """Response shape for the user's notification inbox."""

    items = UserNotificationSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    unreadCount = serializers.IntegerField(min_value=0)
    channels = serializers.ListField(child=serializers.CharField())
