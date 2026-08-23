from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from apps.theory.media_conversion.ffmpeg import FFmpegConversionError, check_ffmpeg_available
from apps.theory.media_conversion.files import resolve_media_directory
from apps.theory.media_conversion.mobile_variants import (
    build_image_variant,
    build_mobile_variant_title,
    build_video_variant,
)
from apps.theory.media_urls import build_question_media_url
from apps.theory.models import MediaType, Question


class Command(BaseCommand):
    help = (
        "Build phone-sized copies of question media and point the offline "
        "manifest at them. Safe to rerun: existing variants are skipped."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "media_directory",
            nargs="?",
            default=None,
            help="Directory holding the question media. Defaults to MEDIA_ROOT/prefix.",
        )
        parser.add_argument(
            "--ffmpeg-binary",
            default="ffmpeg",
            help="Path to the ffmpeg binary used for video variants.",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Rebuild variants that already exist on disk.",
        )
        parser.add_argument(
            "--limit",
            type=int,
            default=0,
            help="Stop after this many built variants. 0 means no limit.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report what would be built without writing files or the database.",
        )

    def handle(self, *args, **options):
        directory = resolve_media_directory(options["media_directory"])
        if not directory.is_dir():
            raise CommandError(f"Media directory does not exist: {directory}")

        check_ffmpeg_available(options["ffmpeg_binary"])

        built = 0
        skipped = 0
        missing = 0
        total_bytes = 0
        limit = options["limit"]

        questions = (
            Question.objects.filter(is_active=True)
            .exclude(media_title="")
            .exclude(media_type="")
            .order_by("external_id")
        )

        for question in questions.iterator():
            source_path = directory / question.media_title
            if not source_path.exists():
                missing += 1
                continue

            variant_title = build_mobile_variant_title(
                question.media_title, media_type=question.media_type
            )
            target_path = directory / variant_title

            if target_path.exists() and not options["force"]:
                skipped += 1
            elif options["dry_run"]:
                built += 1
            else:
                try:
                    if question.media_type == MediaType.IMAGE:
                        build_image_variant(source_path, target_path)
                    else:
                        build_video_variant(
                            source_path,
                            target_path,
                            ffmpeg_binary=options["ffmpeg_binary"],
                        )
                except (OSError, FFmpegConversionError) as exc:
                    raise CommandError(str(exc)) from exc
                built += 1

            if not options["dry_run"] and target_path.exists():
                variant_bytes = target_path.stat().st_size
                total_bytes += variant_bytes
                variant_url = build_question_media_url(variant_title)
                if (
                    question.mobile_media_url != variant_url
                    or question.mobile_media_bytes != variant_bytes
                ):
                    question.mobile_media_url = variant_url
                    question.mobile_media_bytes = variant_bytes
                    question.save(update_fields=["mobile_media_url", "mobile_media_bytes"])

            # Checked outside the write branch so --limit also bounds a dry run,
            # which is the mode somebody reaches for to see what a limited run
            # would do.
            if limit and built >= limit:
                break

        if options["dry_run"]:
            self.stdout.write(self.style.WARNING("Dry run only. Nothing was written."))

        self.stdout.write(
            self.style.SUCCESS(
                "Built theory mobile media. "
                f"built: {built}, skipped existing: {skipped}, "
                f"missing sources: {missing}, "
                f"variant bytes recorded: {total_bytes}."
            )
        )
        if missing:
            self.stdout.write(
                self.style.WARNING(
                    f"{missing} question(s) reference a file that is not in {Path(directory).name}."
                )
            )
