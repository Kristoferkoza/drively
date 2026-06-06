from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.constants import DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS
from apps.driver_zone.models import DriverZonePost


def validate_publication_cooldown(*, author):
    """Prevent repeated user submissions from the same account in short bursts."""

    if not author or not getattr(author, "is_authenticated", False):
        return

    threshold = timezone.now() - timedelta(seconds=DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS)
    has_recent_post = DriverZonePost.objects.filter(
        author=author,
        created_at__gte=threshold,
    ).exists()

    if has_recent_post:
        raise serializers.ValidationError(
            {
                "nonFieldErrors": [
                    "Kolejną treść w Strefie kierowcy możesz zgłosić po 5 minutach."
                ]
            }
        )
