from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.utils.translation import gettext_lazy as _

from .models import (
    User,
    UserLoginEvent,
    UserNotification,
    UserNotificationDelivery,
    UserNotificationPreferences,
)


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    ordering = ("email",)
    list_display = (
        "email",
        "uuid",
        "first_name",
        "last_name",
        "phone",
        "birth_date",
        "is_staff",
        "is_active",
        "date_joined",
    )
    search_fields = ("email", "first_name", "last_name", "phone")
    readonly_fields = (
        "uuid",
        "data_confirmed_at",
        "terms_accepted_at",
        "privacy_accepted_at",
        "last_login",
        "last_password_change_at",
        "email_verified_at",
        "date_joined",
    )
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (
            _("Personal info"),
            {
                "fields": (
                    "uuid",
                    "first_name",
                    "last_name",
                    "birth_date",
                    "phone",
                    "avatar_url",
                )
            },
        ),
        (
            _("Consents"),
            {
                "fields": (
                    "data_confirmed_at",
                    "terms_accepted_at",
                    "privacy_accepted_at",
                )
            },
        ),
        (
            _("Permissions"),
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                ),
            },
        ),
        (
            _("Important dates"),
            {"fields": ("last_login", "last_password_change_at", "email_verified_at", "date_joined")},
        ),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "last_name",
                    "birth_date",
                    "phone",
                    "avatar_url",
                    "password1",
                    "password2",
                ),
            },
        ),
    )


@admin.register(UserNotificationPreferences)
class UserNotificationPreferencesAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "email",
        "push",
        "sms",
        "lesson_reminders",
        "exam_reminders",
        "progress_updates",
        "marketing",
        "show_learning_section",
        "updated_at",
    )
    search_fields = ("user__email", "user__first_name", "user__last_name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(UserLoginEvent)
class UserLoginEventAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "device",
        "ip_address",
        "location",
        "logged_at",
    )
    list_filter = ("logged_at",)
    search_fields = (
        "user__email",
        "user__first_name",
        "user__last_name",
        "device",
        "ip_address",
        "user_agent",
    )
    readonly_fields = (
        "uuid",
        "user",
        "ip_address",
        "user_agent",
        "device",
        "location",
        "logged_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


class UserNotificationDeliveryInline(admin.TabularInline):
    model = UserNotificationDelivery
    extra = 0
    readonly_fields = (
        "uuid",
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
    readonly_fields = ("uuid", "created_at", "updated_at")
