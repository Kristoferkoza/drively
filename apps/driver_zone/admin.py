from django.contrib import admin

from .models import (
    DriverZoneCareerGoal,
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZoneExamMistake,
    DriverZoneGlossaryTerm,
    DriverZoneJobAlert,
    DriverZoneLegalUpdateSubscription,
    DriverZonePost,
    DriverZonePostStatusHistory,
    DriverZoneReminder,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
    DriverZoneTag,
    DriverZoneUserPreference,
)


@admin.register(DriverZoneCareerGoal)
class DriverZoneCareerGoalAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "slug",
        "cost_level",
        "job_offer_type",
        "is_active",
        "order",
        "updated_at",
    )
    list_filter = ("is_active", "cost_level", "job_offer_type", "updated_at")
    search_fields = (
        "title",
        "slug",
        "description",
        "material_search_tag",
    )
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("uuid", "created_at", "updated_at")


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


@admin.register(DriverZoneJobAlert)
class DriverZoneJobAlertAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "user",
        "is_active",
        "city",
        "license_category",
        "job_offer_type",
        "job_work_mode",
        "job_experience_level",
        "last_notified_at",
        "updated_at",
    )
    list_filter = (
        "is_active",
        "license_category",
        "job_offer_type",
        "job_contract_type",
        "job_work_mode",
        "job_experience_level",
        "last_notified_at",
        "updated_at",
    )
    search_fields = ("name", "city", "user__email")
    readonly_fields = ("uuid", "created_at", "updated_at", "last_notified_at")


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
        "price_type",
        "is_premium_included",
        "commercial_label",
        "author_verification_status",
        "employer_verification_status",
        "job_offer_type",
        "job_contract_type",
        "job_work_mode",
        "job_experience_level",
        "job_salary",
        "job_salary_min",
        "job_salary_max",
        "job_application_deadline",
        "is_remote_recruitment",
        "rating_average",
        "rating_count",
        "view_count",
        "cta_click_count",
        "report_count",
        "rejection_reason",
        "is_featured",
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
        "content_freshness_status",
        "content_last_reviewed_at",
        "legal_scope",
        "legal_impact_level",
        "is_legal_alert",
        "material_type",
        "learning_category",
        "course_stage",
        "price_type",
        "is_premium_included",
        "commercial_label",
        "author_verification_status",
        "employer_verification_status",
        "job_offer_type",
        "job_contract_type",
        "job_work_mode",
        "job_experience_level",
        "is_remote_recruitment",
        "is_featured",
        "rejection_reason",
        "published_at",
        "expires_at",
    )
    search_fields = (
        "title",
        "excerpt",
        "content",
        "content_freshness_note",
        "organization_name",
        "employer_description",
        "employer_website_url",
        "legal_alert_title",
        "legal_alert_summary",
        "author_role",
        "author_city",
        "author_school_name",
        "author_bio",
        "job_requirements",
        "job_responsibilities",
        "job_salary",
        "job_benefits",
        "job_contract_type",
        "job_experience_level",
        "contact_email",
        "contact_phone",
        "author__email",
    )
    readonly_fields = (
        "uuid",
        "created_at",
        "updated_at",
        "reviewed_at",
        "rating_average",
        "rating_count",
        "view_count",
        "cta_click_count",
        "report_count",
    )
    filter_horizontal = ("tags",)


class DriverZoneSavedPostAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "created_at")
    list_filter = ("created_at",)
    search_fields = ("user__email", "post__title", "post__organization_name")
    readonly_fields = ("created_at",)


@admin.register(DriverZoneSavedJobOffer)
class DriverZoneSavedJobOfferAdmin(DriverZoneSavedPostAdmin):
    pass


@admin.register(DriverZoneSavedEducationalMaterial)
class DriverZoneSavedEducationalMaterialAdmin(DriverZoneSavedPostAdmin):
    pass


@admin.register(DriverZoneCompletedEducationalMaterial)
class DriverZoneCompletedEducationalMaterialAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "completed_at")
    list_filter = ("completed_at",)
    search_fields = ("user__email", "post__title", "post__organization_name")
    readonly_fields = ("completed_at",)


@admin.register(DriverZoneEducationalMaterialRating)
class DriverZoneEducationalMaterialRatingAdmin(admin.ModelAdmin):
    list_display = ("user", "post", "value", "updated_at")
    list_filter = ("value", "updated_at")
    search_fields = ("user__email", "post__title", "post__organization_name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(DriverZoneContentReport)
class DriverZoneContentReportAdmin(admin.ModelAdmin):
    list_display = ("post", "reason", "status", "user", "resolved_by", "updated_at")
    list_filter = ("status", "reason", "updated_at", "resolved_at")
    search_fields = ("post__title", "post__organization_name", "user__email", "note")
    readonly_fields = ("created_at", "updated_at", "resolved_at")


@admin.register(DriverZoneUserPreference)
class DriverZoneUserPreferenceAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "city",
        "course_stage",
        "interested_in_job_offers",
        "notify_about_recommendations",
        "updated_at",
    )
    list_filter = (
        "course_stage",
        "interested_in_job_offers",
        "notify_about_recommendations",
        "updated_at",
    )
    search_fields = ("user__email", "city")
    readonly_fields = ("uuid", "created_at", "updated_at")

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
