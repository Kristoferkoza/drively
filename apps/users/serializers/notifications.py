from rest_framework import serializers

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
        channels = [
            delivery.channel
            for delivery in obj.deliveries.all()
            if delivery.channel
        ]
        if UserNotificationDeliveryChannel.PLATFORM not in channels:
            channels.append(UserNotificationDeliveryChannel.PLATFORM)
        return channels


class UserNotificationListResponseSerializer(serializers.Serializer):
    """Response shape for the user's notification inbox."""

    items = UserNotificationSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    unreadCount = serializers.IntegerField(min_value=0)
    channels = serializers.ListField(child=serializers.CharField())
