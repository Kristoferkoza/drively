"""Office tasks: the work the inbox cannot derive.

The inbox answers what the product sees and this answers what somebody agreed to do, which is why it is a model rather than another provider: mixing them leaves either a derived row nobody can close or a manual one that vanishes when the state changes.
"""

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager
from apps.common.models import TimeStampedModel, UuidModel

from .choices import OfficeTaskStatus
from .office_choices import DataSensitivity


class OfficeTask(UuidModel, TimeStampedModel):
    """One thing the office agreed to do."""

    # A task can name a student and what is wrong with their paperwork.
    data_sensitivity = DataSensitivity.OPERATIONAL

    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="office_tasks",
        on_delete=models.CASCADE,
    )
    # filed where the creator works; empty means visible to the whole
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

    # The row level policy is the floor inside a request and this is the floor
    # outside one, like every school-scoped table: a policy alone leaves
    # commands and scripts reading every school.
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
