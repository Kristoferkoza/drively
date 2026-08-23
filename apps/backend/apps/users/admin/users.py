from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.utils.translation import gettext_lazy as _

from ..models import User, UserNotificationPreferences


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
            {
                "fields": (
                    "last_login",
                    "last_password_change_at",
                    "email_verified_at",
                    "date_joined",
                )
            },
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
        "marketing_consent_at",
        "show_learning_section",
        "updated_at",
    )
    search_fields = ("user__email", "user__first_name", "user__last_name")
    readonly_fields = (
        "created_at",
        "updated_at",
        "marketing_consent_at",
        "marketing_consent_version",
        "marketing_consent_withdrawn_at",
    )
