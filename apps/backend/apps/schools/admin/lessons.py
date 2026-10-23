from django.contrib import admin

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonOfficialEntry,
    LessonTeachingNote,
)
from ..services.lesson_documentation import _is_official_entry_frozen


@admin.register(DrivingLesson)
class DrivingLessonAdmin(admin.ModelAdmin):
    list_display = (
        "enrollment",
        "school",
        "instructor",
        "vehicle",
        "category",
        "status",
        "topic",
        "start_location",
        "starts_at",
        "ends_at",
        "cancelled_by",
        "completed_by",
        "no_show_marked_by",
    )
    search_fields = (
        "enrollment__user__email",
        "enrollment__user__first_name",
        "enrollment__user__last_name",
        "school__name",
        "instructor__user__email",
        "vehicle__brand",
        "vehicle__model",
        "start_location",
        "start_location_note",
        "completion_note",
        "no_show_note",
    )
    list_filter = ("status", "topic", "category", "school__city")
    readonly_fields = (
        "uuid",
        "created_at",
        "updated_at",
        "status",
        "completed_at",
        "cancelled_at",
        "no_show_marked_at",
    )
    autocomplete_fields = (
        "enrollment",
        "school",
        "instructor",
        "vehicle",
        "category",
        "completed_by",
        "cancelled_by",
        "no_show_marked_by",
    )


@admin.register(LessonOfficialEntry)
class LessonOfficialEntryAdmin(admin.ModelAdmin):
    list_display = (
        "lesson",
        "school",
        "student_name_snapshot",
        "instructor_name_snapshot",
        "category_snapshot",
        "lesson_date",
        "status",
        "locked_at",
    )
    search_fields = (
        "lesson__uuid",
        "school__name",
        "student_name_snapshot",
        "instructor_name_snapshot",
        "instructor_record_number_snapshot",
        "vehicle_registration_snapshot",
    )
    list_filter = ("status", "category_snapshot", "lesson_date", "school__city")
    readonly_fields = (
        "uuid",
        "status",
        "instructor_signed_at",
        "student_signed_at",
        "locked_at",
        "locked_by",
        "created_at",
        "updated_at",
    )
    autocomplete_fields = ("lesson", "school", "enrollment", "created_by", "updated_by")

    # A signed entry changes only through an amendment, which keeps the old value's hash and the audit row.
    def has_change_permission(self, request, obj=None):
        return (
            obj is None or not _is_official_entry_frozen(obj)
        ) and super().has_change_permission(request, obj)

    def has_delete_permission(self, request, obj=None):
        return (
            obj is None or not _is_official_entry_frozen(obj)
        ) and super().has_delete_permission(request, obj)


@admin.register(LessonTeachingNote)
class LessonTeachingNoteAdmin(admin.ModelAdmin):
    list_display = (
        "lesson",
        "school",
        "program_topic",
        "visibility",
        "progress_rating",
        "created_by",
    )
    search_fields = (
        "lesson__uuid",
        "school__name",
        "program_topic",
        "route_summary",
        "tasks_performed",
        "mistakes",
        "instructor_interventions",
        "next_lesson_plan",
        "legacy_completion_note",
    )
    list_filter = ("visibility", "progress_rating", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("lesson", "school", "enrollment", "created_by", "updated_by")


@admin.register(LessonEntryAmendment)
class LessonEntryAmendmentAdmin(admin.ModelAdmin):
    list_display = (
        "created_at",
        "school",
        "lesson",
        "field_name",
        "status",
        "requested_by",
    )
    search_fields = (
        "lesson__uuid",
        "school__name",
        "field_name",
        "field_label",
        "reason",
        "resolution_note",
        "requested_by__email",
    )
    list_filter = ("status", "field_name", "school__city", "created_at")
    readonly_fields = ("uuid", "status", "old_value_hash", "created_at", "updated_at")
    autocomplete_fields = (
        "official_entry",
        "school",
        "lesson",
        "membership",
        "requested_by",
        "resolved_by",
    )

    # The service resolves an amendment and writes its audit row; an admin edit would skip both.
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(LessonDocumentationAuditLog)
class LessonDocumentationAuditLogAdmin(admin.ModelAdmin):
    list_display = (
        "created_at",
        "school",
        "lesson",
        "enrollment",
        "action",
        "actor",
        "membership",
    )
    search_fields = (
        "lesson__uuid",
        "enrollment__uuid",
        "school__name",
        "actor__email",
        "actor__first_name",
        "actor__last_name",
    )
    list_filter = ("action", "school__city", "created_at")
    readonly_fields = (
        "uuid",
        "school",
        "lesson",
        "enrollment",
        "official_entry",
        "teaching_note",
        "membership",
        "actor",
        "action",
        "metadata",
        "ip_address",
        "user_agent",
        "created_at",
    )
    autocomplete_fields = (
        "school",
        "lesson",
        "official_entry",
        "teaching_note",
        "membership",
        "actor",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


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


@admin.register(InstructorBookableLessonSlot)
class InstructorBookableLessonSlotAdmin(admin.ModelAdmin):
    list_display = (
        "school",
        "instructor",
        "date",
        "starts_at",
        "ends_at",
        "is_active",
    )
    search_fields = (
        "school__name",
        "instructor__user__email",
        "instructor__user__first_name",
        "instructor__user__last_name",
        "note",
    )
    list_filter = ("is_active", "date", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("school", "instructor")
