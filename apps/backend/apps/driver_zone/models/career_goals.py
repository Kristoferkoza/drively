import uuid

from django.db import models


class DriverZoneCareerGoalCostLevel(models.TextChoices):
    LOW = "LOW", "Niski"
    MEDIUM = "MEDIUM", "Średni"
    HIGH = "HIGH", "Wysoki"


class DriverZoneCareerGoal(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    slug = models.SlugField(max_length=120, unique=True)
    title = models.CharField(max_length=160)
    description = models.CharField(max_length=520)
    license_categories = models.JSONField(default=list, blank=True)
    required_qualifications = models.JSONField(default=list, blank=True)
    required_documents = models.JSONField(default=list, blank=True)
    medical_requirements = models.JSONField(default=list, blank=True)
    suggested_steps = models.JSONField(default=list, blank=True)
    estimated_timeline = models.CharField(max_length=140, blank=True)
    cost_level = models.CharField(
        max_length=20,
        choices=DriverZoneCareerGoalCostLevel.choices,
        default=DriverZoneCareerGoalCostLevel.MEDIUM,
    )
    material_search_tag = models.CharField(max_length=80, blank=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("order", "title")
        indexes = [
            models.Index(
                fields=("is_active", "order"),
                name="dz_career_goal_active_idx",
            ),
            models.Index(fields=("slug",), name="dz_career_goal_slug_idx"),
        ]

    def __str__(self) -> str:
        return self.title
