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
        # A message between attempts is neither delivered nor failed, and a
        # backlog beyond the batch is neither as well; a summary that skipped
        # both read as "all clear" while the queue still held work (QA-10).
        self.stdout.write(
            self.style.SUCCESS(
                "Dostarczone: {delivered}, pominięte: {skipped}, błędy: {failed}, "
                "odłożone do ponowienia: {retrying}. W kolejce zostaje: {remaining}, "
                "z tego czeka na kolejną próbę: {waiting}.".format(**counts)
            )
        )
