"""Learner inquiries, readable by the Drively team and writable by nobody (L26-MKT-06).

The funnel had no window at all: whether inquiries arrive, and whether schools
answer them, could only be established by opening a database shell. The answer
to both is in `status` and `handled_at`, so this is a list with two filters
rather than a workflow. The workflow belongs to the school, in its own panel,
where the row is answered.

Read-only on purpose. A team member who edits a school's inquiry changes what
that school sees in its queue without the school ever knowing, and a status
moved from here would make `handled_by` name somebody who never made the call.

The list column stops at "who asked, from which school, in what state". The
phone number and the e-mail address stay in the detail view: reading them is
answering one inquiry, not measuring the funnel, and the two should not cost
the same click.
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
