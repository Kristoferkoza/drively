from django.core.management.base import BaseCommand

from apps.schools.services.school_lead_retention import (
    SCHOOL_LEAD_RETENTION_MONTHS,
    anonymize_expired_school_leads,
    get_expired_school_leads,
    get_school_lead_retention_cutoff,
)


class Command(BaseCommand):
    help = (
        f"Strips contact details from declined/unresponsive school leads "
        f"{SCHOOL_LEAD_RETENTION_MONTHS} months after their status last changed."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many leads are due without anonymising anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            due = get_expired_school_leads(get_school_lead_retention_cutoff()).count()
            self.stdout.write(self.style.SUCCESS(f"{due} lead(s) due for anonymisation."))
            return

        anonymized = anonymize_expired_school_leads()
        self.stdout.write(self.style.SUCCESS(f"Anonymised {anonymized} expired lead(s)."))
