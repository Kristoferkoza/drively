from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.users.models import (
    UserNotification,
    UserNotificationDeliveryChannel,
    UserNotificationPreferences,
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

NOTIFICATION_LIST_DEFAULT_LIMIT = 20


def get_notification_queryset(user):
    """Return platform inbox notifications owned by the authenticated user."""

    return UserNotification.objects.filter(user=user).prefetch_related("deliveries")


@extend_schema(responses=UserNotificationListResponseSerializer)
class NotificationInboxView(APIView):
    """List platform notifications for the authenticated user.

    The response intentionally exposes channel metadata even though the current
    UI renders only platform notifications. This keeps the contract ready for
    later e-mail, SMS and push delivery processors.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        queryset = get_notification_queryset(request.user)
        status_filter = request.query_params.get("status", "all")
        type_filter = request.query_params.get("type", "")
        priority_filter = request.query_params.get("priority", "")

        if status_filter == "unread":
            queryset = queryset.filter(read_at__isnull=True)
        elif status_filter == "read":
            queryset = queryset.filter(read_at__isnull=False)

        if type_filter:
            queryset = queryset.filter(type=type_filter)
        if priority_filter:
            queryset = queryset.filter(priority=priority_filter)

        total_count = queryset.count()
        unread_count = UserNotification.objects.filter(
            user=request.user,
            read_at__isnull=True,
        ).count()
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

    permission_classes = (IsAuthenticated,)

    def post(self, request, notification_uuid):
        notification = get_object_or_404(
            get_notification_queryset(request.user),
            uuid=notification_uuid,
        )

        if notification.read_at is None:
            notification.read_at = timezone.now()
            notification.save(update_fields=["read_at", "updated_at"])

        unread_count = UserNotification.objects.filter(
            user=request.user,
            read_at__isnull=True,
        ).count()
        return Response(
            {
                "notification": UserNotificationSerializer(notification).data,
                "unreadCount": unread_count,
            }
        )


@extend_schema(request=None, responses=NotificationReadAllResponseSerializer)
class NotificationReadAllView(APIView):
    """Mark all platform inbox notifications as read for the current user."""

    permission_classes = (IsAuthenticated,)

    def post(self, request):
        updated_count = UserNotification.objects.filter(
            user=request.user,
            read_at__isnull=True,
        ).update(read_at=timezone.now(), updated_at=timezone.now())

        return Response(
            {
                "updatedCount": updated_count,
                "unreadCount": 0,
            }
        )


class NotificationPreferencesView(generics.RetrieveUpdateAPIView):
    serializer_class = NotificationPreferencesSerializer
    permission_classes = (IsAuthenticated,)

    def get_object(self):
        preferences, _ = UserNotificationPreferences.objects.get_or_create(
            user=self.request.user,
        )
        return preferences
