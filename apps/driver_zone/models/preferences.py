import uuid

from django.conf import settings
from django.db import models

from ..choices import DriverZoneCourseStage


class DriverZoneUserPreference(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        related_name="driver_zone_preferences",
        on_delete=models.CASCADE,
    )
    city = models.CharField(max_length=120, blank=True)
    course_stage = models.CharField(
        max_length=40,
        choices=DriverZoneCourseStage.choices,
        blank=True,
    )
    license_categories = models.JSONField(default=list, blank=True)
    topics = models.JSONField(default=list, blank=True)
    learning_categories = models.JSONField(default=list, blank=True)
    job_offer_types = models.JSONField(default=list, blank=True)
    interested_in_job_offers = models.BooleanField(default=True)
    notify_about_recommendations = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-updated_at", "-id")
        indexes = [
            models.Index(fields=("city",), name="dz_user_pref_city_idx"),
            models.Index(fields=("course_stage",), name="dz_user_pref_stage_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.user_id} - preferencje Strefy kierowcy"
