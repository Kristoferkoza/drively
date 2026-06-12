from django.core.management.base import BaseCommand

from apps.driver_zone.services.legal_update_subscriptions import (
    notify_driver_zone_legal_update_subscriptions,
)


class Command(BaseCommand):
    help = "Create notifications for Driver Zone legal update subscriptions."

    def handle(self, *args, **options):
        sent_count = notify_driver_zone_legal_update_subscriptions()
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {sent_count} Driver Zone legal update subscription "
                "notifications."
            )
        )
