from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost


class DriverZoneModerationSubmissionAuthorMixin:
    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"

    def get_authorEmail(self, post):
        if post.author_id:
            return post.author.email

        return ""

    def get_authorPublishedMaterialsCount(self, post):
        if post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
            return 0

        if post.author_id:
            return DriverZonePost.objects.filter(
                kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
                status=DriverZonePostStatus.PUBLISHED,
                published_at__lte=timezone.now(),
                author_id=post.author_id,
            ).count()

        if not post.author_name:
            return 0

        return DriverZonePost.objects.filter(
            kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            status=DriverZonePostStatus.PUBLISHED,
            published_at__lte=timezone.now(),
            author_name=post.author_name,
            organization_name=post.organization_name,
        ).count()
