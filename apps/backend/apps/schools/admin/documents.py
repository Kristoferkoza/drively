from django.contrib import admin

from ..models import CourseDocument, CourseDocumentAttachment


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
    readonly_fields = ("uuid", "created_at", "updated_at", "verified_at")
    autocomplete_fields = ("enrollment", "verified_by")


@admin.register(CourseDocumentAttachment)
class CourseDocumentAttachmentAdmin(admin.ModelAdmin):
    list_display = ("original_filename", "document", "uploaded_by", "size", "created_at")
    search_fields = (
        "original_filename",
        "document__enrollment__user__email",
        "document__enrollment__user__first_name",
        "document__enrollment__user__last_name",
    )
    list_filter = ("content_type", "created_at")
    readonly_fields = ("uuid", "created_at", "size", "content_type")
    autocomplete_fields = ("document", "uploaded_by")
