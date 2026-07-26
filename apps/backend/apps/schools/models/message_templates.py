"""School-editable message wording (L26-KOM-03)."""

import uuid

from django.db import models

from .choices import DataSensitivity, SchoolMessageTemplateKind


class SchoolMessageTemplate(models.Model):
    """One school's wording for one message type."""

    data_sensitivity = DataSensitivity.OPERATIONAL

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="message_templates",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(max_length=40, choices=SchoolMessageTemplateKind.choices)
    title = models.CharField(max_length=160)
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("kind",)
        constraints = [
            models.UniqueConstraint(
                fields=("school", "kind"),
                name="unique_school_message_template_kind",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.school_id}: {self.kind}"
