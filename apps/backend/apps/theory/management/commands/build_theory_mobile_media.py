from pathlib import Path

from django.core.management.base import BaseCommand, CommandError

from apps.theory.media_conversion.ffmpeg import FFmpegConversionError, check_ffmpeg_available
from apps.theory.media_conversion.files import resolve_media_directory
from apps.theory.media_conversion.mobile_variants import (
    build_image_variant,
    build_mobile_variant_title,
    build_video_variant,
    name_variant_by_content,
)
from apps.theory.media_urls import build_question_media_url
from apps.theory.models import MediaType, Question


class Command(BaseCommand):
    help = (
        "Build phone-sized copies of question media and point the offline "
        "manifest at them. Safe to rerun: a question whose recorded variant is "
        "still on disk is skipped. Variant names carry a content hash, so a "
        "rebuilt file is a new name and reaches phones that hold the old one."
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

            # What this question already has, if anything. Asking the record
            # rather than predicting a file name is what lets a variant be named
            # after its content: a name nobody can guess is still one we stored.
            recorded_path = (
                directory / Path(question.mobile_media_url).name
                if question.mobile_media_url
                else None
            )
            variant_path = None

            if recorded_path is not None and recorded_path.exists() and not options["force"]:
                skipped += 1
                variant_path = recorded_path
            elif options["dry_run"]:
                built += 1
            else:
                scratch_path = directory / build_mobile_variant_title(
                    question.media_title, media_type=question.media_type
                )
                try:
                    if question.media_type == MediaType.IMAGE:
                        build_image_variant(source_path, scratch_path)
                    else:
                        build_video_variant(
                            source_path,
                            scratch_path,
                            ffmpeg_binary=options["ffmpeg_binary"],
                        )
                except (OSError, FFmpegConversionError) as exc:
                    raise CommandError(str(exc)) from exc
                variant_path = name_variant_by_content(scratch_path)
                if recorded_path is not None and recorded_path != variant_path:
                    # Nothing declares the old variant any more, and leaving it
                    # would grow the media directory with every rebuild.
                    recorded_path.unlink(missing_ok=True)
                built += 1

            if variant_path is not None:
                variant_bytes = variant_path.stat().st_size
                total_bytes += variant_bytes
                variant_url = build_question_media_url(variant_path.name)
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
