from django.core.management.base import BaseCommand

from apps.payments.notifications import (
    PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
    notify_payment_subscriptions_ending_soon,
)


class Command(BaseCommand):
    help = "Create payment subscription lifecycle notifications."

    def add_arguments(self, parser):
        parser.add_argument(
            "--ending-soon-days",
            type=int,
            default=PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
            help="Number of days before period end to notify active subscribers.",
        )
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
            help="Maximum number of subscriptions to process in one run.",
        )

    def handle(self, *args, **options):
        days = max(1, options["ending_soon_days"])
        batch_size = max(1, options["batch_size"])
        notified_count = notify_payment_subscriptions_ending_soon(
            days=days,
            batch_size=batch_size,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Created {notified_count} ending subscription notifications."
            )
        )
