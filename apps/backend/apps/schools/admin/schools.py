from django.contrib import admin

from ..models import DrivingSchool, SchoolAnnouncement


@admin.register(DrivingSchool)
class DrivingSchoolAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "city",
        "phone",
        "email",
        "join_code",
        "is_registry_verified",
        "is_active",
    )
    search_fields = ("name", "city", "email", "phone", "join_code", "registry_number")
    list_filter = ("is_active", "is_registry_verified", "city")
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(SchoolAnnouncement)
class SchoolAnnouncementAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "school",
        "author",
        "pinned",
        "visibility",
        "published_at",
        "edited_at",
    )
    search_fields = ("title", "content", "school__name", "author__email")
    list_filter = ("pinned", "visibility", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at", "edited_at")
    autocomplete_fields = ("school", "author")
