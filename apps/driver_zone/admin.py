from django.contrib import admin

from .models import DriverZonePost, DriverZoneTag


@admin.register(DriverZoneTag)
class DriverZoneTagAdmin(admin.ModelAdmin):
    list_display = ("label", "slug")
    search_fields = ("label", "slug")
    prepopulated_fields = {"slug": ("label",)}


@admin.register(DriverZonePost)
class DriverZonePostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "kind",
        "status",
        "license_category",
        "city",
        "organization_name",
        "author",
        "published_at",
        "expires_at",
    )
    list_filter = (
        "kind",
        "status",
        "license_category",
        "city",
        "published_at",
        "expires_at",
    )
    search_fields = (
        "title",
        "excerpt",
        "content",
        "organization_name",
        "author__email",
    )
    readonly_fields = ("uuid", "created_at", "updated_at", "reviewed_at")
    filter_horizontal = ("tags",)
