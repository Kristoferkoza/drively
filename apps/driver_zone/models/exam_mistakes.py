import uuid

from django.db import models


class DriverZoneExamMistakeSeverity(models.TextChoices):
    LOW = "LOW", "Niski"
    MEDIUM = "MEDIUM", "Średni"
    HIGH = "HIGH", "Wysoki"


class DriverZoneExamMistake(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    slug = models.SlugField(max_length=100, unique=True)
    title = models.CharField(max_length=140)
    description = models.CharField(max_length=420)
    recommended_action = models.CharField(max_length=500, blank=True)
    material_search_tag = models.CharField(max_length=80, blank=True)
    license_category = models.CharField(max_length=10, blank=True)
    city = models.CharField(max_length=120, blank=True)
    severity = models.CharField(
        max_length=20,
        choices=DriverZoneExamMistakeSeverity.choices,
        default=DriverZoneExamMistakeSeverity.MEDIUM,
    )
    is_active = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("order", "title")
        indexes = [
            models.Index(
                fields=("is_active", "order"),
                name="dz_exam_mistake_active_idx",
            ),
            models.Index(fields=("slug",), name="dz_exam_mistake_slug_idx"),
            models.Index(
                fields=("license_category", "city"),
                name="dz_exam_mistake_scope_idx",
            ),
        ]

    def __str__(self) -> str:
        return self.title
