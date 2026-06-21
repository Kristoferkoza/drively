from django.contrib import admin

from ..models import (
    DrivingLesson,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
)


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
