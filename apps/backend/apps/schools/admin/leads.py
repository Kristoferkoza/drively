"""Lead workflow lives here and nowhere else (L26-SUPPLY-01 § 5).

No CRM panel, no outbound e-mail — the delivery worker (KOM-02) does not exist
and building one is a human decision. At the scale this test runs (dozens of
leads), the admin list with filters *is* the workflow, and anything more would
be tooling built before the thing it tools is known to work.
"""

from django.contrib import admin
from django.utils import timezone

from ..models import SchoolLead


@admin.register(SchoolLead)
class SchoolLeadAdmin(admin.ModelAdmin):
    list_display = (
        "school_name",
        "city_label",
        "instructor_count",
        "status",
        "source",
        "created_at",
        "assigned_to",
    )
    list_filter = ("status", "city", "source", "instructor_count", "decline_reason")
    search_fields = ("school_name", "contact_name", "phone", "email", "city_other")
    date_hierarchy = "created_at"
    autocomplete_fields = ("assigned_to",)
    readonly_fields = (
        "uuid",
        "created_at",
        "updated_at",
        "status_changed_at",
        "status_changed_by",
        "anonymized_at",
    )
    fieldsets = (
        (
            "Zgłoszenie",
            {
                "fields": (
                    "uuid",
                    "school_name",
                    ("city", "city_other"),
                    "contact_name",
                    ("phone", "email"),
                    "instructor_count",
                    "interests",
                    ("contact_consent", "marketing_consent"),
                    "source",
                    "created_at",
                )
            },
        ),
        (
            "Obsługa",
            {
                "fields": (
                    "status",
                    ("decline_reason", "decline_note"),
                    "assigned_to",
                    "team_notes",
                    ("status_changed_at", "status_changed_by"),
                    "anonymized_at",
                    "updated_at",
                )
            },
        ),
    )

    @admin.display(description="Miasto", ordering="city")
    def city_label(self, lead):
        return lead.city_label

    def save_model(self, request, obj, form, change):
        """Stamp who moved the lead and when, so time-in-stage is measurable."""
        if "status" in form.changed_data or not change:
            obj.status_changed_at = timezone.now()
            obj.status_changed_by = request.user
        super().save_model(request, obj, form, change)
