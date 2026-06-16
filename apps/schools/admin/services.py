from django.contrib import admin

from ..models import SchoolService


@admin.register(SchoolService)
class SchoolServiceAdmin(admin.ModelAdmin):
    list_display = (
        "school",
        "name",
        "service_type",
        "available_as_course_addon",
        "available_standalone",
        "course_addon_price",
        "standalone_price",
        "is_active",
    )
    search_fields = ("school__name", "name", "description")
    list_filter = (
        "service_type",
        "fulfillment_type",
        "available_as_course_addon",
        "available_standalone",
        "is_active",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "categories")
    filter_horizontal = ("categories",)
