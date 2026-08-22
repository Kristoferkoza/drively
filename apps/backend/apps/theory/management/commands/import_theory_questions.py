from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from apps.theory.importers import (
    DEFAULT_SHEET_NAME,
    VERIFICATION_SHEET_NAME,
    import_theory_questions,
    parse_theory_question_spreadsheet,
)
from apps.theory.importers.constants import TRANSLATION_COLUMN_HEADERS


class Command(BaseCommand):
    help = "Import theory questions from the official driver candidate XLSX catalog."

    def add_arguments(self, parser):
        parser.add_argument("xlsx_path", help="Path to the XLSX question catalog.")
        parser.add_argument(
            "--release-version",
            required=True,
            help=(
                "Ministry catalog version taken from the source filename, "
                "formatted YYYY-MM (KATALOG_..._072026.xlsx is 2026-07)."
            ),
        )
        parser.add_argument(
            "--license-category",
            default=None,
            help=(
                "Optional driving license category code used to import only rows "
                "matching the spreadsheet Kategorie column. By default, all "
                "driving license categories are imported."
            ),
        )
        parser.add_argument(
            "--include-verification-sheet",
            action="store_true",
            help="Also import rows from the hidden W trakcie weryfikacji sheet.",
        )
        parser.add_argument(
            "--media-base-url",
            default=getattr(settings, "THEORY_MEDIA_BASE_URL", ""),
            help="Public base URL where files from the Media column are hosted.",
        )
        parser.add_argument(
            "--deactivate-missing",
            action="store_true",
            help="Mark active DB questions missing from the imported dataset as inactive.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Parse and validate the spreadsheet without writing changes to the database.",
        )

    def handle(self, *args, **options):
        sheet_names = [DEFAULT_SHEET_NAME]
        if options["include_verification_sheet"]:
            sheet_names.append(VERIFICATION_SHEET_NAME)

        license_category = options["license_category"]

        try:
            parse_result = parse_theory_question_spreadsheet(
                options["xlsx_path"],
                sheet_names=sheet_names,
                license_category=license_category,
                media_base_url=options["media_base_url"],
            )
            import_result = import_theory_questions(
                parse_result.questions,
                release_version=options["release_version"],
                source_file_name=Path(options["xlsx_path"]).name,
                deactivate_missing=options["deactivate_missing"],
                dry_run=options["dry_run"],
            )
        except (OSError, ValueError) as exc:
            raise CommandError(str(exc)) from exc

        if options["dry_run"]:
            self.stdout.write(self.style.WARNING("Dry run only. Database was not changed."))

        summary_prefix = (
            f"Parsed: {len(parse_result.questions)}, "
            if options["dry_run"]
            else f"Created: {import_result.created}, updated: {import_result.updated}, "
        )
        self.stdout.write(
            self.style.SUCCESS(
                "Imported theory questions. "
                f"{summary_prefix}"
                f"deactivated: {import_result.deactivated}, "
                f"skipped rows: {parse_result.skipped_rows}."
            )
        )

        if options["dry_run"]:
            dry_counts = dict.fromkeys(TRANSLATION_COLUMN_HEADERS, 0)
            for question in parse_result.questions:
                for language in question.translations:
                    dry_counts[language] += 1
            self.stdout.write(
                "Translations per language (dry-run): "
                + ", ".join(f"{language}: {count}" for language, count in dry_counts.items())
            )
        else:
            coverage = ", ".join(
                f"{language}: {count}"
                for language, count in import_result.translation_counts.items()
            )
            self.stdout.write(f"Translations per language: {coverage}")

        if parse_result.issues:
            self.stdout.write(self.style.WARNING("Skipped rows with issues:"))
            for issue in parse_result.issues[:20]:
                self.stdout.write(f"- {issue.sheet_name}:{issue.row_number}: {issue.message}")
            remaining = len(parse_result.issues) - 20
            if remaining > 0:
                self.stdout.write(f"... and {remaining} more issues.")
