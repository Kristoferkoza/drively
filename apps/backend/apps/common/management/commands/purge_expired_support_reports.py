from django.core.management.base import BaseCommand

from apps.common.support_retention import (
    SUPPORT_REPORT_RETENTION_MONTHS,
    get_expired_support_reports,
    get_support_report_retention_cutoff,
    purge_expired_support_reports,
)


class Command(BaseCommand):
    help = (
        f"Deletes support reports - and the contact details in them - "
        f"{SUPPORT_REPORT_RETENTION_MONTHS} months after they arrived."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many reports are due without deleting anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            due = get_expired_support_reports(get_support_report_retention_cutoff()).count()
            self.stdout.write(self.style.SUCCESS(f"{due} report(s) due for deletion."))
            return

        purged = purge_expired_support_reports()
        self.stdout.write(self.style.SUCCESS(f"Deleted {purged} expired report(s)."))
