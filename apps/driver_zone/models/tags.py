from django.db import models


class DriverZoneTag(models.Model):
    slug = models.SlugField(max_length=80, unique=True)
    label = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("label",)

    def __str__(self) -> str:
        return self.label
