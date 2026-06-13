from django.core.management.base import BaseCommand

from apps.driver_zone.services.weekly_digest import notify_driver_zone_weekly_digests


class Command(BaseCommand):
    help = "Create weekly digest notifications for Driver Zone recommendations."

    def handle(self, *args, **options):
        sent_count = notify_driver_zone_weekly_digests()
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {sent_count} driver-zone weekly digest notification(s)."
            )
        )
