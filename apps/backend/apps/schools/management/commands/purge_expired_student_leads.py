from django.core.management.base import BaseCommand

from apps.schools.services.student_lead_retention import (
    STUDENT_LEAD_RETENTION_MONTHS,
    get_expired_student_leads,
    get_student_lead_retention_cutoff,
    purge_expired_student_leads,
)


class Command(BaseCommand):
    help = (
        f"Deletes learner inquiries - and the contact details in them - "
        f"{STUDENT_LEAD_RETENTION_MONTHS} months after they arrived."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many inquiries are due without deleting anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            due = get_expired_student_leads(get_student_lead_retention_cutoff()).count()
            self.stdout.write(self.style.SUCCESS(f"{due} inquiry(ies) due for deletion."))
            return

        purged = purge_expired_student_leads()
        self.stdout.write(self.style.SUCCESS(f"Deleted {purged} expired inquiry(ies)."))
