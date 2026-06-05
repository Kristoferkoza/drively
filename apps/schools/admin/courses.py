from django.contrib import admin

from ..models import (
    CourseEnrollment,
    CoursePayment,
    CourseRequirementStatus,
    SchoolCourseExtra,
    SchoolCourseOffer,
)


class SchoolCourseExtraInline(admin.TabularInline):
    model = SchoolCourseExtra
    extra = 0


@admin.register(SchoolCourseOffer)
class SchoolCourseOfferAdmin(admin.ModelAdmin):
    list_display = ("school", "category", "base_price", "is_active", "accepts_enrollments")
    search_fields = ("school__name", "category__code", "name")
    list_filter = ("is_active", "accepts_enrollments", "category")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "category")
    inlines = (SchoolCourseExtraInline,)


@admin.register(CourseEnrollment)
class CourseEnrollmentAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "category", "course_label", "status", "started_at")
    search_fields = ("user__email", "school__name", "category", "course_label")
    list_filter = ("status", "category", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("user", "school")


@admin.register(CourseRequirementStatus)
class CourseRequirementStatusAdmin(admin.ModelAdmin):
    list_display = (
        "enrollment",
        "pkk_completed",
        "medical_certificate_completed",
        "guardian_consent_completed",
        "psychological_certificate_completed",
        "theory_completed",
        "first_aid_completed",
        "internal_practical_exam_passed",
    )
    search_fields = (
        "enrollment__user__email",
        "enrollment__user__first_name",
        "enrollment__user__last_name",
        "enrollment__school__name",
        "pkk_number",
    )
    list_filter = (
        "pkk_completed",
        "medical_certificate_completed",
        "guardian_consent_completed",
        "psychological_certificate_completed",
        "internal_exam_required",
    )
    readonly_fields = ("created_at", "updated_at")
    autocomplete_fields = ("enrollment", "updated_by")


@admin.register(CoursePayment)
class CoursePaymentAdmin(admin.ModelAdmin):
    list_display = (
        "provider_reference",
        "user",
        "course_offer",
        "amount",
        "status",
        "paid_at",
    )
    search_fields = ("provider_reference", "user__email", "course_offer__school__name")
    list_filter = ("status", "provider")
    readonly_fields = ("uuid", "provider_reference", "created_at")
    autocomplete_fields = ("user", "course_offer", "enrollment")
