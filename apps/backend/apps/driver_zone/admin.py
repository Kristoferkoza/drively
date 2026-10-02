from django.contrib import admin
from django.db import models

from .models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneExamMistake,
    DriverZoneGlossaryTerm,
    DriverZoneLegalUpdateSubscription,
    DriverZonePost,
    DriverZonePostStatusHistory,
    DriverZoneReminder,
    DriverZoneSavedEducationalMaterial,
    DriverZoneTag,
)


@admin.register(DriverZoneTag)
class DriverZoneTagAdmin(admin.ModelAdmin):
    list_display = ("label", "slug")
    search_fields = ("label", "slug")
    prepopulated_fields = {"slug": ("label",)}


@admin.register(DriverZoneExamMistake)
class DriverZoneExamMistakeAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "slug",
        "severity",
        "license_category",
        "city",
        "is_active",
        "order",
        "updated_at",
    )
    list_filter = ("is_active", "severity", "license_category", "city", "updated_at")
    search_fields = ("title", "slug", "description", "recommended_action")
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(DriverZoneGlossaryTerm)
class DriverZoneGlossaryTermAdmin(admin.ModelAdmin):
    list_display = ("term", "slug", "category", "is_active", "order", "updated_at")
    list_filter = ("is_active", "category", "updated_at")
    search_fields = ("term", "slug", "short_description", "description")
    prepopulated_fields = {"slug": ("term",)}
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(DriverZoneLegalUpdateSubscription)
class DriverZoneLegalUpdateSubscriptionAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "user",
        "is_active",
        "important_only",
        "city",
        "license_category",
        "legal_scope",
        "legal_impact_level",
        "last_notified_at",
        "updated_at",
    )
    list_filter = (
        "is_active",
        "important_only",
        "license_category",
        "legal_scope",
        "legal_impact_level",
        "last_notified_at",
        "updated_at",
    )
    search_fields = ("name", "city", "user__email")
    readonly_fields = ("uuid", "created_at", "updated_at", "last_notified_at")


@admin.register(DriverZoneReminder)
class DriverZoneReminderAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "user",
        "reminder_type",
        "due_date",
        "notify_days_before",
        "is_active",
        "completed_at",
        "last_notified_at",
    )
    list_filter = (
        "reminder_type",
        "is_active",
        "completed_at",
        "due_date",
        "last_notified_at",
    )
    search_fields = ("title", "note", "user__email")
    readonly_fields = ("uuid", "created_at", "updated_at", "last_notified_at")


@admin.register(DriverZonePost)
class DriverZonePostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "kind",
        "status",
        "license_category",
        "city",
        "content_freshness_status",
        "content_last_reviewed_at",
        "legal_scope",
        "legal_impact_level",
        "is_legal_alert",
        "legal_alert_expires_at",
        "material_type",
        "learning_category",
        "course_stage",
        "commercial_label",
        "author_verification_status",
        "view_count",
        "report_count",
        "rejection_reason",
        "is_featured",
        "organization_name",
        "author",
        "published_at",
    )
    list_filter = (
        "kind",
        "status",
        "license_category",
        "city",
        "content_freshness_status",
        "content_last_reviewed_at",
        "legal_scope",
        "legal_impact_level",
        "is_legal_alert",
        "material_type",
        "learning_category",
        "course_stage",
        "commercial_label",
        "author_verification_status",
        "is_featured",
        "rejection_reason",
        "published_at",
    )
    search_fields = (
        "title",
        "excerpt",
        "content",
        "content_freshness_note",
        "organization_name",
        "legal_alert_title",
        "legal_alert_summary",
        "author_role",
        "author_city",
        "author_school_name",
        "author_bio",
        "contact_email",
        "contact_phone",
        "author__email",
    )
    # Publication goes through the moderation queue, which records the history and notifies the author.
    readonly_fields = (
        "uuid",
        "created_at",
        "updated_at",
        "status",
        "published_at",
        "reviewed_at",
        "view_count",
        "report_count",
    )
    filter_horizontal = ("tags",)
    # Django 6 default, set now: the form field warns on every render until it is explicit.
    formfield_overrides = {models.URLField: {"assume_scheme": "https"}}


@admin.register(DriverZoneSavedEducationalMaterial)
class DriverZoneSavedEducationalMaterialAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__email", "post__title", "post__organization_name")
    readonly_fields = ("created_at",)


@admin.register(DriverZoneCompletedEducationalMaterial)
class DriverZoneCompletedEducationalMaterialAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "completed_at")
    list_filter = ("completed_at",)
    search_fields = ("user__email", "post__title", "post__organization_name")
    readonly_fields = ("completed_at",)


@admin.register(DriverZonePostStatusHistory)
class DriverZonePostStatusHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "post",
        "old_status",
        "new_status",
        "actor",
        "rejection_reason",
        "created_at",
    )
    list_filter = ("new_status", "old_status", "rejection_reason", "created_at")
    search_fields = ("post__title", "actor__email", "note")
    readonly_fields = ("created_at",)
