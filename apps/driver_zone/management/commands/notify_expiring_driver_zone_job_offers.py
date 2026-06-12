from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.constants import DRIVER_ZONE_JOB_OFFER_EXPIRY_REMINDER_DAYS
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.services.notifications import notify_driver_zone_job_offer_expiring


class Command(BaseCommand):
    help = "Create reminders for published driver-zone job offers expiring soon."

    def handle(self, *args, **options):
        now = timezone.now()
        reminder_until = now + timedelta(days=DRIVER_ZONE_JOB_OFFER_EXPIRY_REMINDER_DAYS)
        posts = list(
            DriverZonePost.objects.select_related("author").filter(
                kind=DriverZonePostKind.JOB_OFFER,
                status=DriverZonePostStatus.PUBLISHED,
                author__isnull=False,
                expires_at__gt=now,
                expires_at__lte=reminder_until,
                job_offer_expiry_notified_at__isnull=True,
            )
        )

        for post in posts:
            notify_driver_zone_job_offer_expiring(post=post)

        DriverZonePost.objects.filter(id__in=[post.id for post in posts]).update(
            job_offer_expiry_notified_at=now,
            updated_at=now,
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Created {len(posts)} driver-zone job offer expiry reminder(s)."
            )
        )
