from django.core.management.base import BaseCommand

from apps.driver_zone.services.reminders import notify_driver_zone_reminders


class Command(BaseCommand):
    help = "Create deadline notifications for driver-zone reminders due soon."

    def handle(self, *args, **options):
        sent_count = notify_driver_zone_reminders()
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {sent_count} driver-zone reminder notification(s)."
            )
        )
