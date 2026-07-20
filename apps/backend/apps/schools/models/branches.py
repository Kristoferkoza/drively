import uuid

from django.db import models


class Branch(models.Model):
    """A physical location (oddział) of a driving school.

    Every school has at least one branch. The migration that introduces this
    model creates a default branch for each existing school and copies its
    address, and ``apps.schools.services.branches.ensure_default_branch`` keeps
    that invariant for schools created afterwards.

    Branch scope narrows staff access *inside* a school: a membership with
    ``all_branches=False`` reaches only resources of its assigned branches
    (``SchoolStaffMembership.branches``). An empty branch set is never "all" —
    ``all_branches`` is the explicit, fail-closed marker for school-wide access.
    Branch scope sits *inside* tenant scope, never instead of it.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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
