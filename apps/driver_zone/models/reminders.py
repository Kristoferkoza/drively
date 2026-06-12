import uuid

from django.conf import settings
from django.db import models

from ..choices import DriverZoneReminderType


class DriverZoneReminder(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_reminders",
        on_delete=models.CASCADE,
    )
    title = models.CharField(max_length=140)
    reminder_type = models.CharField(
        max_length=40,
        choices=DriverZoneReminderType.choices,
        default=DriverZoneReminderType.OTHER,
    )
    due_date = models.DateField()
    notify_days_before = models.PositiveSmallIntegerField(default=7)
    repeat_interval_months = models.PositiveSmallIntegerField(null=True, blank=True)
    note = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    last_notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("completed_at", "due_date", "-updated_at", "-id")
        indexes = [
            models.Index(
                fields=("user", "is_active", "due_date"),
                name="dz_reminder_user_due_idx",
            ),
            models.Index(
                fields=("is_active", "completed_at", "due_date"),
                name="dz_reminder_notify_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("user", "title"),
                name="uniq_driver_zone_reminder_title",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} - {self.title}"
