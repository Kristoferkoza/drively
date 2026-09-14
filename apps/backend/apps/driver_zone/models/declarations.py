from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from ..choices import LearnerDeclarationKind


class LearnerDeclaration(UuidModel, TimeStampedModel):
    """What the learner did outside the product, recorded by the learner.

    Separate from CourseReadiness, which the school states and which gates the exam: a declaration gates nothing, or somebody could talk their way into one.
    """

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_declarations",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(max_length=32, choices=LearnerDeclarationKind.choices)
    happened_on = models.DateField()
    note = models.TextField(blank=True)

    class Meta:
        ordering = ("-happened_on", "-id")
        constraints = [
            # One answer per step: a second "I applied for the profile" is a
            # correction of the first, not another fact.
            models.UniqueConstraint(
                fields=("user", "kind"),
                name="uniq_learner_declaration_kind",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "kind"),
                name="dz_declaration_user_kind_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id}: {self.kind} ({self.happened_on})"
