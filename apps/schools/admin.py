from django.contrib import admin

from .models import CourseEnrollment, DrivingSchool, SchoolStaffMembership


@admin.register(DrivingSchool)
class DrivingSchoolAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "phone", "email", "is_active")
    search_fields = ("name", "city", "email", "phone")
    list_filter = ("is_active", "city")
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(SchoolStaffMembership)
class SchoolStaffMembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "position", "is_active", "active_students_count")
    search_fields = ("user__email", "school__name", "position")
    list_filter = ("is_active", "school__city")
    readonly_fields = ("created_at", "updated_at")
    autocomplete_fields = ("user", "school")


@admin.register(CourseEnrollment)
class CourseEnrollmentAdmin(admin.ModelAdmin):
    list_display = ("user", "school", "category", "course_label", "status", "started_at")
    search_fields = ("user__email", "school__name", "category", "course_label")
    list_filter = ("status", "category", "school__city")
    readonly_fields = ("uuid", "created_at", "updated_at")
    autocomplete_fields = ("user", "school")
