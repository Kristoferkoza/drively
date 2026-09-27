from django.core.management.base import BaseCommand

from apps.payments.refund_resolution import reconcile_pending_refunds


class Command(BaseCommand):
    help = "Odpytuje operatora o wynik zwrotów oczekujących na potwierdzenie (QA-OPS-005)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--batch-size",
            type=int,
            default=100,
            help="Maksymalna liczba zwrotów przetwarzanych w jednym uruchomieniu.",
        )

    def handle(self, *args, **options):
        batch_size = max(1, options["batch_size"])
        reconciled_count = reconcile_pending_refunds(batch_size=batch_size)
        self.stdout.write(self.style.SUCCESS(f"Rozstrzygnięto {reconciled_count} zwrotów."))
