"""What the user-facing lists and the OAuth callback may be asked through the query string."""

from rest_framework import serializers

from apps.common.query_serializers import ClampedIntegerField, PagedQuerySerializer, TextField

NOTIFICATION_LIST_DEFAULT_LIMIT = 20


class NotificationListQuerySerializer(PagedQuerySerializer):
    limit = ClampedIntegerField(default=NOTIFICATION_LIST_DEFAULT_LIMIT, maximum=100)
    status = TextField()
    type = TextField()
    priority = TextField()


class SocialOAuthCallbackQuerySerializer(serializers.Serializer):
    error = TextField()
    code = TextField()
    state = TextField()
