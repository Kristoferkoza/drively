from django.core.management.base import BaseCommand

from apps.driver_zone.services.job_alerts import notify_driver_zone_job_alerts


class Command(BaseCommand):
    help = "Create notifications for active Driver Zone job offer alerts."

    def handle(self, *args, **options):
        sent_count = notify_driver_zone_job_alerts()
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {sent_count} Driver Zone job alert notifications."
            )
        )
