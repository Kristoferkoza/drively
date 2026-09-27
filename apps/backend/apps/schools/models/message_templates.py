"""School-editable message wording."""

from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from .choices import SchoolMessageTemplateKind
from .office_choices import DataSensitivity


class SchoolMessageTemplate(UuidModel, TimeStampedModel):
    """One school's wording for one message type."""

    data_sensitivity = DataSensitivity.OPERATIONAL

    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="message_templates",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(max_length=40, choices=SchoolMessageTemplateKind.choices)
    title = models.CharField(max_length=160)
    body = models.TextField()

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
