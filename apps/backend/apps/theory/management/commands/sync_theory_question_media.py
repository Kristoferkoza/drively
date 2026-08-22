from pathlib import Path, PurePosixPath

from django.conf import settings
from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.theory.models import Question


class Command(BaseCommand):
    help = "Upload theory question media files to configured storage and update DB media URLs."

    def add_arguments(self, parser):
        parser.add_argument(
            "source_directory",
            help="Directory containing files referenced by Question.media_title.",
        )
        parser.add_argument(
            "--prefix",
            default=getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions"),
            help="Storage prefix used for uploaded files.",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Delete and re-upload files that already exist in storage.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Show what would be uploaded without changing storage or the database.",
        )

    def handle(self, *args, **options):
        source_directory = Path(options["source_directory"])
        if not source_directory.exists() or not source_directory.is_dir():
            raise CommandError(f"Source directory does not exist: {source_directory}")

        prefix = str(options["prefix"] or "").strip("/")
        files_by_name = self._build_files_by_name(source_directory)
        referenced_questions = Question.objects.exclude(media_title="").order_by("external_id")

        uploaded = 0
        skipped_existing = 0
        updated = 0
        missing = []

        with transaction.atomic():
            for question in referenced_questions:
                media_file = files_by_name.get(question.media_title.lower())
                if media_file is None:
                    missing.append(question.media_title)
                    continue

                storage_name = self._build_storage_name(prefix, question.media_title)
                should_upload = True

                if default_storage.exists(storage_name):
                    if options["force"]:
                        if not options["dry_run"]:
                            default_storage.delete(storage_name)
                    else:
                        should_upload = False
                        skipped_existing += 1

                if should_upload:
                    uploaded += 1
                    if not options["dry_run"]:
                        with media_file.open("rb") as file_handle:
                            default_storage.save(storage_name, File(file_handle))

                if not options["dry_run"]:
                    media_url = default_storage.url(storage_name)
                    # The download screen promises a number of megabytes, and
                    # this is the only pass that has the file itself in hand.
                    file_size = media_file.stat().st_size
                    changed_fields = []
                    if question.media_url != media_url:
                        question.media_url = media_url
                        changed_fields.append("media_url")
                    if question.media_bytes != file_size:
                        question.media_bytes = file_size
                        changed_fields.append("media_bytes")
                    if changed_fields:
                        question.save(update_fields=[*changed_fields, "updated_at"])
                        updated += 1
                else:
                    updated += 1

            if options["dry_run"]:
                transaction.set_rollback(True)

        if options["dry_run"]:
            self.stdout.write(
                self.style.WARNING("Dry run only. Storage and database were not changed.")
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Synced theory question media. "
                f"uploaded: {uploaded}, "
                f"skipped existing: {skipped_existing}, "
                f"updated questions: {updated}, "
                f"missing files: {len(missing)}."
            )
        )

        if missing:
            self.stdout.write(self.style.WARNING("Missing files referenced by questions:"))
            for filename in sorted(set(missing))[:30]:
                self.stdout.write(f"- {filename}")
            remaining = len(set(missing)) - 30
            if remaining > 0:
                self.stdout.write(f"... and {remaining} more files.")

    def _build_files_by_name(self, source_directory: Path) -> dict[str, Path]:
        files_by_name = {}
        duplicate_names = set()

        for path in source_directory.rglob("*"):
            if not path.is_file():
                continue

            key = path.name.lower()
            if key in files_by_name:
                duplicate_names.add(path.name)
                continue

            files_by_name[key] = path

        if duplicate_names:
            duplicate_list = ", ".join(sorted(duplicate_names)[:10])
            raise CommandError(
                "Source directory contains duplicate media filenames. "
                f"Resolve duplicates before sync. Examples: {duplicate_list}"
            )

        return files_by_name

    def _build_storage_name(self, prefix: str, filename: str) -> str:
        safe_filename = Path(filename).name
        if not prefix:
            return safe_filename
        return PurePosixPath(prefix, safe_filename).as_posix()
