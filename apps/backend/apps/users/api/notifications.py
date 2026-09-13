from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.users.models import UserNotificationDeliveryChannel
from apps.users.selectors.notifications import (
    apply_notification_filters,
    count_unread_notifications,
    get_user_notifications,
)
from apps.users.serializers.api_responses import (
    NotificationReadAllResponseSerializer,
    NotificationReadResponseSerializer,
)
from apps.users.serializers.notifications import (
    NotificationPreferencesSerializer,
    UserNotificationListResponseSerializer,
    UserNotificationSerializer,
)
from apps.users.services.notifications import (
    get_or_create_notification_preferences,
    mark_all_notifications_read,
    mark_notification_read,
)

NOTIFICATION_LIST_DEFAULT_LIMIT = 20


@extend_schema(responses=UserNotificationListResponseSerializer)
class NotificationInboxView(APIView):
    """List platform notifications for the authenticated user.

    The channel metadata travels although only platform notifications are rendered, which keeps the contract ready for the other delivery processors.
    """

    def get(self, request):
        queryset = apply_notification_filters(
            get_user_notifications(request.user),
            request,
        )

        total_count = queryset.count()
        unread_count = count_unread_notifications(request.user)
        limit = get_limit_query_param(
            request,
            default=NOTIFICATION_LIST_DEFAULT_LIMIT,
        )
        offset = get_offset_query_param(request)
        items = list(queryset[offset : offset + limit])

        serializer = UserNotificationListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "unreadCount": unread_count,
                "channels": [choice[0] for choice in UserNotificationDeliveryChannel.choices],
            },
        )
        return Response(serializer.data)


@extend_schema(request=None, responses=NotificationReadResponseSerializer)
class NotificationReadView(APIView):
    """Mark one notification as read in the platform inbox."""

    def post(self, request, notification_uuid):
        notification = get_object_or_404(
            get_user_notifications(request.user),
            uuid=notification_uuid,
        )
        mark_notification_read(notification)
        unread_count = count_unread_notifications(request.user)
        return Response(
            {
                "notification": UserNotificationSerializer(notification).data,
                "unreadCount": unread_count,
            }
        )


@extend_schema(request=None, responses=NotificationReadAllResponseSerializer)
class NotificationReadAllView(APIView):
    """Mark all platform inbox notifications as read for the current user."""

    def post(self, request):
        updated_count = mark_all_notifications_read(request.user)

        return Response(
            {
                "updatedCount": updated_count,
                "unreadCount": 0,
            }
        )


class NotificationPreferencesView(generics.RetrieveUpdateAPIView):
    serializer_class = NotificationPreferencesSerializer

    def get_object(self):
        return get_or_create_notification_preferences(self.request.user)
