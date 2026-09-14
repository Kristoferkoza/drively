from django.db import models

from apps.common.models import TimeStampedModel, UuidModel


class DriverZoneGlossaryTerm(UuidModel, TimeStampedModel):
    slug = models.SlugField(max_length=80, unique=True)
    term = models.CharField(max_length=120)
    short_description = models.CharField(max_length=320)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=80, blank=True)
    source_label = models.CharField(max_length=120, blank=True)
    source_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=100)

    class Meta:
        ordering = ("order", "term")
        indexes = [
            models.Index(fields=("is_active", "order"), name="dz_glossary_active_idx"),
            models.Index(fields=("slug",), name="dz_glossary_slug_idx"),
        ]

    def __str__(self) -> str:
        return self.term
