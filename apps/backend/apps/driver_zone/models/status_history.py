from django.conf import settings
from django.db import models
from django.utils import timezone

from ..choices import DriverZonePostStatus, DriverZoneSubmissionRejectionReason
from .posts import DriverZonePost


class DriverZonePostStatusHistory(models.Model):
    post = models.ForeignKey(
        DriverZonePost,
        related_name="status_history",
        on_delete=models.CASCADE,
    )
    old_status = models.CharField(
        max_length=20,
        choices=DriverZonePostStatus.choices,
        blank=True,
    )
    new_status = models.CharField(
        max_length=20,
        choices=DriverZonePostStatus.choices,
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_status_changes",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    note = models.CharField(max_length=500, blank=True)
    rejection_reason = models.CharField(
        max_length=40,
        choices=DriverZoneSubmissionRejectionReason.choices,
        blank=True,
    )
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("post", "-created_at"),
                name="dz_post_status_hist_post_idx",
            ),
            models.Index(
                fields=("actor", "-created_at"),
                name="dz_post_status_hist_actor_idx",
            ),
            models.Index(
                fields=("new_status", "-created_at"),
                name="dz_post_status_hist_state_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.post_id}: {self.old_status or 'NEW'} -> {self.new_status}"
