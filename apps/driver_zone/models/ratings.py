from django.conf import settings
from django.db import models

from .posts import DriverZonePost


class DriverZoneEducationalMaterialRating(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_educational_material_ratings",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="educational_material_ratings",
        on_delete=models.CASCADE,
    )
    value = models.PositiveSmallIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_edu_material_rating",
            ),
            models.CheckConstraint(
                condition=models.Q(value__gte=1, value__lte=5),
                name="driver_zone_edu_rating_value_range",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "updated_at"),
                name="dz_edu_rating_user_idx",
            ),
            models.Index(fields=("post",), name="dz_edu_rating_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} rated {self.post_id}: {self.value}"
