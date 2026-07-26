from django.core.management.base import BaseCommand

from apps.users.services.email_delivery import process_pending_email_deliveries


class Command(BaseCommand):
    """Drain the pending e-mail notification queue once (L26-KOM-02).

    Run on a schedule. One pass handles a bounded batch, so a backlog spreads
    over several runs instead of turning one invocation into an unbounded job.
    """

    help = "Wysyła oczekujące powiadomienia e-mail przez skonfigurowanego dostawcę."

    def handle(self, *args, **options):
        counts = process_pending_email_deliveries()
        self.stdout.write(
            self.style.SUCCESS(
                "Dostarczone: {delivered}, pominięte: {skipped}, błędy: {failed}.".format(**counts)
            )
        )
