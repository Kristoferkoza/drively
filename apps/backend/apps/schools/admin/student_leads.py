"""Learner inquiries, readable by the team and writable by nobody: the funnel lives in
`status` and `handled_at`, and an edit here would change a school's queue behind its back.
Phone and e-mail stay in the detail view, since reading them is answering one inquiry.
"""

from django.contrib import admin

from ..models import StudentLead


@admin.register(StudentLead)
class StudentLeadAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "school",
        "category",
        "status",
        "waiting_for_seat",
        "created_at",
        "handled_at",
        "handled_by",
    )
    list_filter = ("status", "school", "category")
    date_hierarchy = "created_at"
    list_select_related = ("school", "category", "handled_by")

    fields = (
        "uuid",
        "school",
        "category",
        "course_offer",
        "name",
        "phone",
        "email",
        "message",
        "status",
        "handled_at",
        "handled_by",
        "created_at",
        "updated_at",
    )
    readonly_fields = fields

    @admin.display(description="Czeka na miejsce", boolean=True)
    def waiting_for_seat(self, lead):
        return lead.is_waiting_for_seat

    def has_add_permission(self, request):
        # An inquiry is something a learner sent. One typed in here would be a
        # school's queue item with nobody behind it.
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        # Retention removes these on its own schedule; a single row deleted by
        # hand takes the funnel's history with it.
        return False
