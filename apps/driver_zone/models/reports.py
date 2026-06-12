from django.conf import settings
from django.db import models

from ..choices import (
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
)
from .posts import DriverZonePost


class DriverZoneContentReport(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_content_reports",
        on_delete=models.CASCADE,
    )
    post = models.ForeignKey(
        DriverZonePost,
        related_name="content_reports",
        on_delete=models.CASCADE,
    )
    reason = models.CharField(
        max_length=32,
        choices=DriverZoneContentReportReason.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=DriverZoneContentReportStatus.choices,
        default=DriverZoneContentReportStatus.OPEN,
    )
    note = models.CharField(max_length=500, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="resolved_driver_zone_content_reports",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    resolution_note = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_content_report",
            )
        ]
        indexes = [
            models.Index(
                fields=("post", "updated_at"),
                name="dz_content_report_post_idx",
            ),
            models.Index(
                fields=("user", "updated_at"),
                name="dz_content_report_user_idx",
            ),
            models.Index(
                fields=("status", "updated_at"),
                name="dz_content_report_status_idx",
            ),
            models.Index(
                fields=("reason", "updated_at"),
                name="dz_content_report_reason_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} reported {self.post_id}: {self.reason}"
