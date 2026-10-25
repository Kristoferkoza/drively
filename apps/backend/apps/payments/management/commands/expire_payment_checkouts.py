from django.core.management.base import BaseCommand

from apps.payments.checkout_lifecycle import expire_stale_checkout_sessions


class Command(BaseCommand):
    help = "Wygasza płatności, którym minął czas na zapłatę."

    def add_arguments(self, parser):
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
            help="Maksymalna liczba płatności przetwarzanych w jednym uruchomieniu.",
        )

    def handle(self, *args, **options):
        batch_size = max(1, options["batch_size"])
        expired_count = expire_stale_checkout_sessions(batch_size=batch_size)
        self.stdout.write(self.style.SUCCESS(f"Wygaszono {expired_count} sesji checkoutu."))
