from django.core.management.base import BaseCommand, CommandError

from apps.theory.catalog_manifest import refresh_release_metadata
from apps.theory.models import QuestionCatalogRelease


class Command(BaseCommand):
    help = (
        "Recompute question content hashes and measured bundle sizes for the "
        "current catalog release. Run last, after media sync and video conversion."
    )

    def handle(self, *args, **options):
        try:
            changed, sizes = refresh_release_metadata()
        except QuestionCatalogRelease.DoesNotExist as exc:
            raise CommandError(str(exc)) from exc

        total_bytes = sum(sizes.values())
        self.stdout.write(
            self.style.SUCCESS(
                "Refreshed the catalog release. "
                f"Hashes updated: {changed}, "
                f"categories measured: {len(sizes)}, "
                f"total bundle bytes: {total_bytes}."
            )
        )
