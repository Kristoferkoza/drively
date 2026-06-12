from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.constants import (
    DRIVER_ZONE_JOB_OFFER_DAILY_SUBMISSION_LIMIT,
    DRIVER_ZONE_JOB_OFFER_MONTHLY_SUBMISSION_LIMIT,
    DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS,
)
from apps.driver_zone.models import DriverZonePost


def _raise_submission_limit_error(message: str):
    raise serializers.ValidationError({"nonFieldErrors": [message]})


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
        _raise_submission_limit_error(
            "Kolejną treść w Strefie kierowcy możesz zgłosić po 5 minutach."
        )


def validate_job_offer_submission_volume(*, author):
    """Limit repeated job-offer submissions from the same account."""

    if not author or not getattr(author, "is_authenticated", False):
        return

    now = timezone.now()
    base_queryset = DriverZonePost.objects.filter(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
    )

    daily_count = base_queryset.filter(created_at__gte=now - timedelta(days=1)).count()
    if daily_count >= DRIVER_ZONE_JOB_OFFER_DAILY_SUBMISSION_LIMIT:
        _raise_submission_limit_error(
            "Osiągnięto dzienny limit zgłoszeń ofert pracy w Strefie kierowcy."
        )

    monthly_count = base_queryset.filter(created_at__gte=now - timedelta(days=30)).count()
    if monthly_count >= DRIVER_ZONE_JOB_OFFER_MONTHLY_SUBMISSION_LIMIT:
        _raise_submission_limit_error(
            "Osiągnięto miesięczny limit zgłoszeń ofert pracy w Strefie kierowcy."
        )


def validate_submission_limits(*, author, kind: str):
    validate_publication_cooldown(author=author)

    if kind == DriverZonePostKind.JOB_OFFER:
        validate_job_offer_submission_volume(author=author)
