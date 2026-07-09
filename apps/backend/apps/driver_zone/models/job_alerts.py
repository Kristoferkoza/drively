import uuid

from django.conf import settings
from django.db import models

from ..choices import (
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
)


class DriverZoneJobAlert(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_job_alerts",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=120)
    city = models.CharField(max_length=120, blank=True)
    license_category = models.CharField(max_length=10, blank=True)
    job_offer_type = models.CharField(
        max_length=40,
        choices=DriverZoneJobOfferType.choices,
        blank=True,
    )
    job_contract_type = models.CharField(
        max_length=40,
        choices=DriverZoneJobContractType.choices,
        blank=True,
    )
    job_work_mode = models.CharField(
        max_length=32,
        choices=DriverZoneJobWorkMode.choices,
        blank=True,
    )
    job_experience_level = models.CharField(
        max_length=40,
        choices=DriverZoneJobExperienceLevel.choices,
        blank=True,
    )
    is_active = models.BooleanField(default=True)
    last_notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-is_active", "-updated_at", "-id")
        indexes = [
            models.Index(
                fields=("user", "is_active", "-updated_at"),
                name="dz_job_alert_user_idx",
            ),
            models.Index(
                fields=("is_active", "last_notified_at"),
                name="dz_job_alert_notify_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("user", "name"),
                name="uniq_driver_zone_job_alert_name",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} - {self.name}"
