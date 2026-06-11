from django.core.management.base import BaseCommand

from apps.payments.subscriptions import expire_payment_subscriptions


class Command(BaseCommand):
    help = "Wygasza subskrypcje, których opłacony okres już się zakończył."

    def add_arguments(self, parser):
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
            help="Maksymalna liczba subskrypcji przetwarzanych w jednym uruchomieniu.",
        )

    def handle(self, *args, **options):
        batch_size = max(1, options["batch_size"])
        expired_count = expire_payment_subscriptions(batch_size=batch_size)
        self.stdout.write(
            self.style.SUCCESS(f"Wygaszono {expired_count} subskrypcji.")
        )
