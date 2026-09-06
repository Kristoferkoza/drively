"""Office tasks: the work the inbox cannot derive (L26-OPS-04).

The operations inbox reads live state, a missing document, an unassigned
student, an expiring licence. It is very good at that, and it can never hold
"call the printer about the certificate paper" or "Anna asked us to move her
course to evenings". Those exist only because somebody said so.

Hence a model rather than another provider: the inbox answers *what does the
product see*, this answers *what did we agree to do*. Mixing the two would make
one of them lie, a derived row that nobody can close, or a manual row that
silently disappears when the underlying state changes.

The optional link to a student is what makes a task actionable rather than a
sticky note. It is a plain reference, not a second copy of the student's data.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import DataSensitivity, OfficeTaskStatus


class OfficeTask(models.Model):
    """One thing the office agreed to do."""

    # A task can name a student and what is wrong with their paperwork.
    data_sensitivity = DataSensitivity.OPERATIONAL

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="office_tasks",
        on_delete=models.CASCADE,
    )
    # QA-28: filed where the creator works; empty means visible to the whole
    # school, see `apply_branch_scope_or_unfiled`.
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="office_tasks",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    title = models.CharField(max_length=160)
    note = models.CharField(max_length=500, blank=True)
    due_on = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=OfficeTaskStatus.choices,
        default=OfficeTaskStatus.OPEN,
    )
    assigned_to = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="assigned_office_tasks",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    # What the task is about, when it is about something the product knows.
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="office_tasks",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_office_tasks",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # The policy from migration 0102 is the floor inside a request; this is the
    # floor outside one, where no request has proved anything. Both, like every
    # other school-scoped table: a policy alone leaves commands and scripts
    # reading every school, and the coverage gate asks for exactly this pair.
    objects = TenantScopedManager()

    class Meta:
        ordering = ("status", "due_on", "-created_at", "-id")
        indexes = [
            models.Index(
                fields=("school", "status", "due_on"),
                name="office_task_queue_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.title} ({self.status})"
