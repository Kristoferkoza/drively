from django.contrib import admin

from .models import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseEnrollment,
    CourseExam,
    CoursePayment,
    CourseRequirementStatus,
    DrivingLesson,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolAnnouncement,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
    SchoolVehicle,
)


class SchoolCourseExtraInline(admin.TabularInline):
    model = SchoolCourseExtra
    extra = 0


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


@admin.register(SchoolCourseOffer)
class SchoolCourseOfferAdmin(admin.ModelAdmin):
    list_display = ("school", "category", "base_price", "is_active", "accepts_enrollments")
    search_fields = ("school__name", "category__code", "name")
    list_filter = ("is_active", "accepts_enrollments", "category")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "category")
    inlines = (SchoolCourseExtraInline,)


@admin.register(SchoolInstructor)
class SchoolInstructorAdmin(admin.ModelAdmin):
    list_display = ("name", "school", "rating", "experience_years", "is_active")
    search_fields = ("name", "school__name")
    list_filter = ("is_active", "school__city")
    readonly_fields = ("uuid",)
    autocomplete_fields = ("school",)


@admin.register(SchoolVehicle)
class SchoolVehicleAdmin(admin.ModelAdmin):
    list_display = (
        "brand",
        "model",
        "year",
        "registration_number",
        "license_category",
        "transmission",
        "status",
        "school",
    )
    search_fields = ("brand", "model", "registration_number", "school__name")
    list_filter = ("status", "transmission", "license_category", "school__city")
    readonly_fields = ("uuid",)
    autocomplete_fields = ("school", "license_category")


@admin.register(SchoolReview)
class SchoolReviewAdmin(admin.ModelAdmin):
    list_display = ("author_name", "school", "category", "rating", "date", "status")
    search_fields = ("author_name", "school__name", "comment")
    list_filter = ("status", "rating", "category")
    readonly_fields = ("uuid",)
    autocomplete_fields = ("school", "category", "author", "enrollment")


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


@admin.register(SchoolStaffMembership)
class SchoolStaffMembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "position", "is_active", "active_students_count")
    search_fields = ("user__email", "school__name", "position")
    list_filter = ("is_active", "school__city")
    readonly_fields = ("created_at", "updated_at")
    autocomplete_fields = ("user", "school")


@admin.register(SchoolStaffJoinRequest)
class SchoolStaffJoinRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "status", "requested_at", "responded_at")
    search_fields = ("user__email", "user__first_name", "user__last_name", "school__name")
    list_filter = ("status", "school__city")
    readonly_fields = ("uuid", "requested_at", "responded_at")
    autocomplete_fields = ("user", "school", "reviewed_by")


@admin.register(CourseEnrollment)
class CourseEnrollmentAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "category", "course_label", "status", "started_at")
    search_fields = ("user__email", "school__name", "category", "course_label")
    list_filter = ("status", "category", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("user", "school")


@admin.register(DrivingLesson)
class DrivingLessonAdmin(admin.ModelAdmin):
    list_display = (
        "enrollment",
        "school",
        "instructor",
        "vehicle",
        "category",
        "status",
        "starts_at",
        "ends_at",
        "cancelled_by",
    )
    search_fields = (
        "enrollment__user__email",
        "enrollment__user__first_name",
        "enrollment__user__last_name",
        "school__name",
        "instructor__user__email",
        "vehicle__brand",
        "vehicle__model",
    )
    list_filter = ("status", "category", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at", "completed_at", "cancelled_at")
    autocomplete_fields = ("enrollment", "school", "instructor", "vehicle", "category")


@admin.register(InstructorAvailabilitySlot)
class InstructorAvailabilitySlotAdmin(admin.ModelAdmin):
    list_display = (
        "school",
        "instructor",
        "weekday",
        "date",
        "starts_at",
        "ends_at",
        "is_available",
    )
    search_fields = (
        "school__name",
        "instructor__user__email",
        "instructor__user__first_name",
        "instructor__user__last_name",
        "note",
    )
    list_filter = ("is_available", "weekday", "date", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "instructor")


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


@admin.register(CourseExam)
class CourseExamAdmin(admin.ModelAdmin):
    list_display = (
        "enrollment",
        "school",
        "kind",
        "type",
        "status",
        "scheduled_at",
        "theory_points",
        "practice_passed",
    )
    search_fields = (
        "enrollment__user__email",
        "enrollment__user__first_name",
        "enrollment__user__last_name",
        "school__name",
        "result_note",
    )
    list_filter = ("kind", "type", "status", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("enrollment", "school", "created_by", "updated_by")
