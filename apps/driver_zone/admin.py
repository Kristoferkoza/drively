from django.contrib import admin

from .models import DriverZonePost


@admin.register(DriverZonePost)
class DriverZonePostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "kind",
        "status",
        "organization_name",
        "author",
        "published_at",
    )
    list_filter = ("kind", "status", "published_at")
    search_fields = ("title", "excerpt", "content", "organization_name", "author__email")
    readonly_fields = ("uuid", "created_at", "updated_at", "reviewed_at")
