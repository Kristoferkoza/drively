from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.schools.services.document_retention import (
    ATTACHMENT_RETENTION_MONTHS,
    get_attachment_retention_cutoff,
    get_expired_attachments,
    purge_expired_document_attachments,
)


class Command(BaseCommand):
    help = (
        f"Deletes course document attachments — and their stored scans — "
        f"{ATTACHMENT_RETENTION_MONTHS} months after upload, once the course is no "
        f"longer active."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many attachments are due without deleting anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            cutoff = get_attachment_retention_cutoff(timezone.now())
            due = get_expired_attachments(cutoff).count()
            self.stdout.write(self.style.SUCCESS(f"{due} attachment(s) due for deletion."))
            return

        purged = purge_expired_document_attachments()
        self.stdout.write(self.style.SUCCESS(f"Deleted {purged} expired attachment(s)."))
