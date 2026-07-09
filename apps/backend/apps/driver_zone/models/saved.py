from django.conf import settings
from django.db import models

from .posts import DriverZonePost


class DriverZoneSavedJobOffer(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="saved_driver_zone_job_offers",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="saved_by_users",
        on_delete=models.CASCADE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_saved_job_offer",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "created_at"),
                name="dz_saved_job_user_idx",
            ),
            models.Index(fields=("post",), name="dz_saved_job_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} saved {self.post_id}"


class DriverZoneSavedEducationalMaterial(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="saved_driver_zone_educational_materials",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="saved_as_educational_material_by_users",
        on_delete=models.CASCADE,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_saved_edu_material",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "created_at"),
                name="dz_saved_edu_user_idx",
            ),
            models.Index(fields=("post",), name="dz_saved_edu_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} saved {self.post_id}"


class DriverZoneCompletedEducationalMaterial(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="completed_driver_zone_educational_materials",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="completed_as_educational_material_by_users",
        on_delete=models.CASCADE,
    )
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-completed_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_completed_edu_material",
            )
        ]
        indexes = [
            models.Index(
                fields=("user", "completed_at"),
                name="dz_completed_edu_user_idx",
            ),
            models.Index(fields=("post",), name="dz_completed_edu_post_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} completed {self.post_id}"
