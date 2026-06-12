from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.schools.services.seed_course_offers import (
    SEED_REGISTRY_PREFIX,
    delete_deprecated_seed_schools,
    delete_seed_schools,
    seed_school_course_offer_dataset,
)


class Command(BaseCommand):
    help = "Seed a Warsaw-only driving school dataset for public search testing."

    def add_arguments(self, parser):
        parser.add_argument(
            "--reset",
            action="store_true",
            help="Delete previously seeded schools before creating the dataset.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["reset"]:
            deleted = delete_seed_schools()
            self.stdout.write(f"Deleted {deleted} previously seeded records.")
        else:
            deleted = delete_deprecated_seed_schools()
            if deleted:
                self.stdout.write(f"Deleted {deleted} deprecated seeded records.")

        result = seed_school_course_offer_dataset()

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded "
                f"{result.schools_count} driving schools and "
                f"{result.offers_count} course offers."
            )
        )
        self.stdout.write(
            "Use --reset when you want to recreate the dataset from scratch."
        )


__all__ = ["Command", "SEED_REGISTRY_PREFIX"]
