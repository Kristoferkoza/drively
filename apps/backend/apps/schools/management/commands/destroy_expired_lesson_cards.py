from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.schools.services.lesson_documentation.retention import (
    destroy_expired_lesson_cards,
    get_card_retention_cutoff,
    get_enrollments_with_expired_cards,
)


class Command(BaseCommand):
    help = (
        "Destroys lesson cards 24 months after their last entry, writing the hours "
        "into the record book first (§ 18 of Dz.U. 2018 poz. 1885)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report how many cards are due without destroying anything.",
        )

    def handle(self, *args, **options):
        if options["dry_run"]:
            cutoff = get_card_retention_cutoff(timezone.now())
            due = len(get_enrollments_with_expired_cards(cutoff))
            self.stdout.write(self.style.SUCCESS(f"{due} lesson card(s) due for destruction."))
            return

        destroyed = destroy_expired_lesson_cards()
        self.stdout.write(self.style.SUCCESS(f"Destroyed {destroyed} expired lesson card(s)."))
