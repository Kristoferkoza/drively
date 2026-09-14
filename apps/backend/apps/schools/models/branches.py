from django.db import models

from apps.common.models import TimeStampedModel, UuidModel


class Branch(UuidModel, TimeStampedModel):
    """A physical location (oddział) of a driving school.

    Every school has at least one, kept by ``ensure_default_branch``, and branch scope narrows staff access inside a school rather than instead of the tenant one: an empty branch set is "none", never "all".
    """

    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="branches",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=255)
    street = models.CharField(max_length=255, blank=True)
    postal_code = models.CharField(max_length=16, blank=True)
    city = models.CharField(max_length=120, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("school_id", "name")
        verbose_name_plural = "branches"
        constraints = [
            models.UniqueConstraint(
                fields=("school",),
                condition=models.Q(is_default=True),
                name="unique_default_branch_per_school",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "is_active")),
        ]

    def __str__(self) -> str:
        return f"{self.name} @ {self.school.name}"
