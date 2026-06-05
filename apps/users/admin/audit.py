from django.contrib import admin

from ..models import UserLoginEvent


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
