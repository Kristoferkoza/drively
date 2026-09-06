from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.theory.catalog_manifest import refresh_release_metadata
from apps.theory.models import CatalogReleaseStatus, Question, QuestionCatalogRelease


class Command(BaseCommand):
    help = (
        "Recompute question content hashes and measured bundle sizes for the "
        "current catalog release. Run last, after media sync, video conversion "
        "and the mobile variants."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--adopt-version",
            default=None,
            help=(
                "Publish this version for questions that are already in the "
                "database but belong to no release, which is the state of any "
                "environment seeded before catalog versioning existed. Format "
                "YYYY-MM. Refused if a release is already published."
            ),
        )

    def handle(self, *args, **options):
        adopt_version = options["adopt_version"]
        if adopt_version:
            self._adopt(adopt_version)

        try:
            changed, sizes = refresh_release_metadata()
        except QuestionCatalogRelease.DoesNotExist as exc:
            raise CommandError(
                f"{exc} Questions imported before versioning existed belong to no "
                f"release; name the ministry catalog they came from with "
                f"--adopt-version YYYY-MM."
            ) from exc

        total_bytes = sum(sizes.values())
        self.stdout.write(
            self.style.SUCCESS(
                "Refreshed the catalog release. "
                f"Hashes updated: {changed}, "
                f"categories measured: {len(sizes)}, "
                f"total bundle bytes: {total_bytes}."
            )
        )

    def _adopt(self, version: str) -> None:
        """Give already-imported questions a release without guessing which one.

        A migration cannot do this. The version says which ministry catalog the
        rows came from, and nothing in the database records that, so guessing it
        would put a false answer where the whole point of the release is to hold
        a true one. The operator knows and passes it in.
        """
        if QuestionCatalogRelease.objects.current() is not None:
            raise CommandError(
                "A release is already published. --adopt-version is only for "
                "environments whose questions predate versioning."
            )

        question_count = Question.objects.filter(is_active=True).count()
        if not question_count:
            raise CommandError("There are no active questions to adopt.")

        release = QuestionCatalogRelease(
            version=version,
            status=CatalogReleaseStatus.PUBLISHED,
            question_count=question_count,
            published_at=timezone.now(),
            notes="Przejęte z pytań zaimportowanych przed wprowadzeniem wersjonowania katalogu.",
        )
        release.full_clean()
        release.save()
        self.stdout.write(
            self.style.SUCCESS(
                f"Adopted {question_count} existing question(s) into release {version}."
            )
        )
