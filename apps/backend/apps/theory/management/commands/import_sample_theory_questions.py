from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.theory.importers.persistence import import_theory_questions
from apps.theory.models import QuestionCatalogRelease
from apps.theory.sample_questions import SAMPLE_CATALOG_SOURCE, build_sample_theory_questions


class Command(BaseCommand):
    help = (
        "Import the sample theory questions kept in this repository, so the demo runs without "
        "the official catalog. Refuses to replace an imported official catalog."
    )

    def handle(self, *args, **options):
        current = QuestionCatalogRelease.objects.current()
        if current is not None and current.source_file_name != SAMPLE_CATALOG_SOURCE:
            raise CommandError(
                f"An official catalog is already published ({current.version}); "
                "the sample questions would supersede it."
            )

        result = import_theory_questions(
            build_sample_theory_questions(),
            release_version=(
                current.version if current else timezone.localdate().strftime("%Y-%m")
            ),
            source_file_name=SAMPLE_CATALOG_SOURCE,
        )
        self.stdout.write(
            self.style.SUCCESS(
                f"Sample theory questions: {result.created} created, {result.updated} updated."
            )
        )
