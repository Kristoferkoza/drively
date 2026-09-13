import uuid

from django.conf import settings
from django.db import models

from ..choices import LearnerDeclarationKind


class LearnerDeclaration(models.Model):
    """What the learner did outside the product, recorded by the learner.

    Separate from CourseReadiness, which the school states and which gates the exam: a declaration gates nothing, or somebody could talk their way into one.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_declarations",
        on_delete=models.CASCADE,
    )
    kind = models.CharField(max_length=32, choices=LearnerDeclarationKind.choices)
    happened_on = models.DateField()
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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
