from django.contrib import admin

from ..models import CourseDocument


@admin.register(CourseDocument)
class CourseDocumentAdmin(admin.ModelAdmin):
    list_display = ("enrollment", "type", "status", "document_number", "verified_at")
    search_fields = (
        "enrollment__user__email",
        "enrollment__user__first_name",
        "enrollment__user__last_name",
        "document_number",
    )
    list_filter = ("type", "status")
    readonly_fields = ("uuid", "status", "created_at", "updated_at", "verified_at")
    autocomplete_fields = ("enrollment", "verified_by")
