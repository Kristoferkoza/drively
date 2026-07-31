from django.core.management.base import BaseCommand

from apps.schools.services.funnel_retention import (
    FUNNEL_EVENT_RETENTION_DAYS,
    get_expired_funnel_events,
    get_funnel_retention_cutoff,
    purge_expired_funnel_events,
)


class Command(BaseCommand):
    help = (
        f"Deletes discovery funnel events older than {FUNNEL_EVENT_RETENTION_DAYS} "
        f"days (13 months, so a month can still be compared with the same month "
        f"a year earlier)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many events are due without deleting anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            due = get_expired_funnel_events(get_funnel_retention_cutoff()).count()
            self.stdout.write(self.style.SUCCESS(f"{due} funnel event(s) due for deletion."))
            return

        purged = purge_expired_funnel_events()
        self.stdout.write(self.style.SUCCESS(f"Deleted {purged} expired funnel event(s)."))
