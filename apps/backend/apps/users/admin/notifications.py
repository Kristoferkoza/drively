from django.contrib import admin

from ..models import UserNotification, UserNotificationDelivery


class UserNotificationDeliveryInline(admin.TabularInline):
    model = UserNotificationDelivery
    extra = 0
    readonly_fields = (
        "uuid",
        "status",
        "created_at",
        "updated_at",
    )


@admin.register(UserNotification)
class UserNotificationAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "title",
        "type",
        "status",
        "priority",
        "read_at",
        "created_at",
    )
    list_filter = ("type", "status", "priority", "read_at", "created_at")
    search_fields = (
        "user__email",
        "user__first_name",
        "user__last_name",
        "title",
        "message",
        "school_name",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    inlines = (UserNotificationDeliveryInline,)


@admin.register(UserNotificationDelivery)
class UserNotificationDeliveryAdmin(admin.ModelAdmin):
    list_display = (
        "notification",
        "channel",
        "status",
        "scheduled_at",
        "delivered_at",
        "created_at",
    )
    list_filter = ("channel", "status", "created_at", "delivered_at")
    search_fields = (
        "notification__user__email",
        "notification__title",
        "provider_message_id",
        "error_message",
    )
    readonly_fields = ("uuid", "status", "created_at", "updated_at")
