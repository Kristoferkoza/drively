from django.contrib import admin

from ..models import SocialAccount, SocialAuthToken


@admin.register(SocialAccount)
class SocialAccountAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "provider",
        "email",
        "display_name",
        "connected_at",
        "last_login_at",
    )
    list_filter = ("provider", "connected_at", "last_login_at")
    search_fields = (
        "user__email",
        "email",
        "display_name",
        "provider_user_id",
    )
    readonly_fields = (
        "uuid",
        "connected_at",
        "last_login_at",
    )


@admin.register(SocialAuthToken)
class SocialAuthTokenAdmin(admin.ModelAdmin):
    list_display = (
        "provider",
        "kind",
        "email",
        "user",
        "expires_at",
        "used_at",
        "created_at",
    )
    list_filter = ("provider", "kind", "expires_at", "used_at", "created_at")
    search_fields = ("email", "user__email", "provider_user_id")
    readonly_fields = (
        "uuid",
        "token_hash",
        "created_at",
        "used_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
