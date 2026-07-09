from django.contrib import admin

from ..models import SchoolInstructor, SchoolStaffJoinRequest, SchoolStaffMembership


@admin.register(SchoolInstructor)
class SchoolInstructorAdmin(admin.ModelAdmin):
    list_display = ("name", "school", "rating", "experience_years", "is_active")
    search_fields = ("name", "school__name")
    list_filter = ("is_active", "school__city")
    readonly_fields = ("uuid",)
    autocomplete_fields = ("school",)


@admin.register(SchoolStaffMembership)
class SchoolStaffMembershipAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "school",
        "position",
        "preferred_lesson_duration_minutes",
        "is_active",
        "active_students_count",
    )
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
