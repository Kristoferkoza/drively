from django.contrib import admin

from .models import LicenseCategory


@admin.register(LicenseCategory)
class LicenseCategoryAdmin(admin.ModelAdmin):
    list_display = ("code", "description", "min_age_years", "is_active", "display_order")
    list_filter = ("is_active", "requires_psychological_certificate", "is_professional")
    search_fields = ("code", "name", "description")
    readonly_fields = ("uuid", "created_at", "updated_at")
