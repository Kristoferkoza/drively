from dataclasses import dataclass
from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneAuthorTrustLevel,
    DriverZoneAuthorVerificationStatus,
    DriverZoneEmployerVerificationStatus,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.constants import (
    DRIVER_ZONE_AUTHOR_TRUSTED_PUBLISHED_POST_THRESHOLD,
    DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS,
    DRIVER_ZONE_SUBMISSION_LIMITS,
)
from apps.driver_zone.models import DriverZonePost


@dataclass(frozen=True)
class DriverZoneSubmissionLimitStatus:
    kind: str
    kind_label: str
    trust_level: str
    trust_level_label: str
    daily_limit: int
    daily_used: int
    monthly_limit: int
    monthly_used: int
    cooldown_seconds: int
    cooldown_remaining_seconds: int
    can_submit: bool
    blocking_reason: str


def _raise_submission_limit_error(message: str):
    raise serializers.ValidationError({"nonFieldErrors": [message]})


def _get_author_posts(author):
    return DriverZonePost.objects.filter(author=author)


def _get_published_author_posts(author):
    return _get_author_posts(author).filter(status=DriverZonePostStatus.PUBLISHED)


def get_driver_zone_author_trust_level(author) -> str:
    if not author or not getattr(author, "is_authenticated", False):
        return DriverZoneAuthorTrustLevel.NEW_AUTHOR.value

    published_posts = _get_published_author_posts(author)

    has_verified_publication = published_posts.filter(
        Q(
            author_verification_status__in=(
                DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR.value,
                DriverZoneAuthorVerificationStatus.VERIFIED_SCHOOL.value,
                DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER.value,
            ),
        )
        | Q(
            employer_verification_status__in=(
                DriverZoneEmployerVerificationStatus.VERIFIED_COMPANY.value,
                DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER.value,
            ),
        ),
    ).exists()
    if has_verified_publication:
        return DriverZoneAuthorTrustLevel.TRUSTED_AUTHOR.value

    published_count = published_posts.count()
    if published_count >= DRIVER_ZONE_AUTHOR_TRUSTED_PUBLISHED_POST_THRESHOLD:
        return DriverZoneAuthorTrustLevel.TRUSTED_AUTHOR.value

    if published_count > 0:
        return DriverZoneAuthorTrustLevel.STANDARD_AUTHOR.value

    return DriverZoneAuthorTrustLevel.NEW_AUTHOR.value


def _get_cooldown_remaining_seconds(*, author) -> int:
    if not author or not getattr(author, "is_authenticated", False):
        return 0

    latest_post = _get_author_posts(author).order_by("-created_at").first()
    if not latest_post:
        return 0

    cooldown_until = latest_post.created_at + timedelta(
        seconds=DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS,
    )
    remaining = int((cooldown_until - timezone.now()).total_seconds())
    return max(0, remaining)


def get_submission_limit_status(*, author, kind: str):
    trust_level = get_driver_zone_author_trust_level(author)
    post_kind = DriverZonePostKind(kind)
    config = DRIVER_ZONE_SUBMISSION_LIMITS[trust_level][post_kind.value]
    now = timezone.now()
    base_queryset = _get_author_posts(author).filter(kind=post_kind.value)
    daily_used = base_queryset.filter(created_at__gte=now - timedelta(days=1)).count()
    monthly_used = base_queryset.filter(
        created_at__gte=now - timedelta(days=30),
    ).count()
    cooldown_remaining_seconds = _get_cooldown_remaining_seconds(author=author)
    blocking_reason = ""

    if cooldown_remaining_seconds > 0:
        blocking_reason = (
            "Kolejną treść w Strefie kierowcy możesz zgłosić po 5 minutach."
        )
    elif daily_used >= config["daily"]:
        blocking_reason = "Osiągnięto dzienny limit zgłoszeń w Strefie kierowcy."
    elif monthly_used >= config["monthly"]:
        blocking_reason = "Osiągnięto miesięczny limit zgłoszeń w Strefie kierowcy."

    return DriverZoneSubmissionLimitStatus(
        kind=post_kind.value,
        kind_label=post_kind.label,
        trust_level=trust_level,
        trust_level_label=DriverZoneAuthorTrustLevel(trust_level).label,
        daily_limit=config["daily"],
        daily_used=daily_used,
        monthly_limit=config["monthly"],
        monthly_used=monthly_used,
        cooldown_seconds=DRIVER_ZONE_PUBLICATION_COOLDOWN_SECONDS,
        cooldown_remaining_seconds=cooldown_remaining_seconds,
        can_submit=blocking_reason == "",
        blocking_reason=blocking_reason,
    )


def get_submission_limit_statuses(*, author):
    return [
        get_submission_limit_status(
            author=author,
            kind=DriverZonePostKind.EDUCATIONAL_MATERIAL.value,
        ),
        get_submission_limit_status(
            author=author,
            kind=DriverZonePostKind.JOB_OFFER.value,
        ),
    ]


def validate_submission_limits(*, author, kind: str):
    status = get_submission_limit_status(author=author, kind=kind)

    if not status.can_submit:
        _raise_submission_limit_error(status.blocking_reason)
