from django.contrib import admin

from ..models import CourseExam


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
    readonly_fields = ("uuid", "status", "created_at", "updated_at")
    autocomplete_fields = ("enrollment", "school", "created_by", "updated_by")
