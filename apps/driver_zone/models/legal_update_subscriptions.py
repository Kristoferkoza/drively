import uuid

from django.conf import settings
from django.db import models

from ..choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
)


class DriverZoneLegalUpdateSubscription(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_legal_update_subscriptions",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=120)
    city = models.CharField(max_length=120, blank=True)
    license_category = models.CharField(max_length=10, blank=True)
    legal_scope = models.CharField(
        max_length=20,
        choices=DriverZoneLegalUpdateScope.choices,
        blank=True,
    )
    legal_impact_level = models.CharField(
        max_length=50,
        choices=DriverZoneLegalImpactLevel.choices,
        blank=True,
    )
    important_only = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    last_notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-is_active", "-updated_at", "-id")
        indexes = [
            models.Index(
                fields=("user", "is_active", "-updated_at"),
                name="dz_legal_sub_user_idx",
            ),
            models.Index(
                fields=("is_active", "last_notified_at"),
                name="dz_legal_sub_notify_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("user", "name"),
                name="uniq_driver_zone_legal_sub_name",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} - {self.name}"
