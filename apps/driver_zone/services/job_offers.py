from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.constants import DRIVER_ZONE_JOB_OFFER_RENEWAL_DAYS
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.services.status_history import create_post_status_history_entry


def get_renewable_job_offer_for_user_or_404(*, post_uuid, user) -> DriverZonePost:
    post = DriverZonePost.objects.filter(uuid=post_uuid).first()
    if not post or post.kind != DriverZonePostKind.JOB_OFFER:
        raise NotFound()

    if not user.is_staff and post.author_id != user.id:
        raise PermissionDenied(
            "Możesz odnowić tylko własną ofertę pracy w Strefie kierowcy."
        )

    if post.status != DriverZonePostStatus.PUBLISHED:
        raise ValidationError(
            {"nonFieldErrors": ["Odnowić można tylko opublikowaną ofertę pracy."]}
        )

    return post


@transaction.atomic
def renew_job_offer(*, post: DriverZonePost, actor) -> DriverZonePost:
    now = timezone.now()
    starts_at = max(post.expires_at or now, now)
    post.expires_at = starts_at + timedelta(days=DRIVER_ZONE_JOB_OFFER_RENEWAL_DAYS)
    post.job_offer_expiry_notified_at = None
    post.updated_at = now
    post.save(
        update_fields=(
            "expires_at",
            "job_offer_expiry_notified_at",
            "updated_at",
        )
    )
    create_post_status_history_entry(
        post=post,
        old_status=DriverZonePostStatus.PUBLISHED,
        new_status=DriverZonePostStatus.PUBLISHED,
        actor=actor,
        note="Odnowiono ofertę pracy i przedłużono jej widoczność o 30 dni.",
    )
    return post
