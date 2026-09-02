from django.contrib import admin
from django.utils import timezone

from .models import SupportReport, SupportReportStatus


@admin.register(SupportReport)
class SupportReportAdmin(admin.ModelAdmin):
    list_display = (
        "subject",
        "surface",
        "status",
        "reporter",
        "contact_email",
        "first_responded_at",
        "created_at",
    )
    list_filter = ("surface", "status", "created_at")
    search_fields = ("uuid", "correlation_id", "subject", "reporter__email", "contact_email")
    readonly_fields = (
        "uuid",
        "surface",
        "reporter",
        "contact_email",
        "app_version",
        "route",
        "correlation_id",
        "created_at",
        "updated_at",
    )
    raw_id_fields = ("reporter", "handled_by")
    actions = ("mark_in_review",)

    @admin.action(description="Oznacz jako w obsłudze")
    def mark_in_review(self, request, queryset):
        for report in queryset:
            report.status = SupportReportStatus.IN_REVIEW
            report.handled_by = request.user
            # First touch only: a later action must not overwrite the moment
            # the criterion actually asks to record.
            if report.first_responded_at is None:
                report.first_responded_at = timezone.now()
            report.save(update_fields=("status", "handled_by", "first_responded_at", "updated_at"))
