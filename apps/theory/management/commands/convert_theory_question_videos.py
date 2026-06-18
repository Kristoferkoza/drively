from __future__ import annotations

from django.core.management.base import BaseCommand, CommandError

from apps.theory.media_conversion import (
    DEFAULT_SOURCE_EXTENSIONS,
    DEFAULT_TARGET_EXTENSION,
    VideoConversionOptions,
    convert_theory_question_videos,
    normalize_extension,
    normalize_extensions,
    resolve_media_directory,
)
from apps.theory.media_conversion.ffmpeg import FFmpegConversionError, check_ffmpeg_available
from apps.theory.media_conversion.reporting import (
    build_conversion_summary_message,
    build_missing_files_report,
)


class Command(BaseCommand):
    help = "Convert imported theory question videos to browser-friendly MP4 files and update media URLs."

    def add_arguments(self, parser):
        parser.add_argument(
            "media_directory",
            nargs="?",
            help=(
                "Directory containing imported media files. Defaults to "
                "MEDIA_ROOT/THEORY_MEDIA_STORAGE_PREFIX."
            ),
        )
        parser.add_argument(
            "--source-extension",
            action="append",
            dest="source_extensions",
            default=[],
            help=(
                "Source video extension to convert, for example .wmv. "
                "Can be passed multiple times. Defaults to common non-web formats."
            ),
        )
        parser.add_argument(
            "--target-extension",
            default=DEFAULT_TARGET_EXTENSION,
            help="Target video extension. Defaults to .mp4.",
        )
        parser.add_argument(
            "--ffmpeg-binary",
            default="ffmpeg",
            help="Path to the ffmpeg binary. Defaults to ffmpeg from PATH.",
        )
        parser.add_argument(
            "--crf",
            type=int,
            default=23,
            help="H.264 quality factor used by ffmpeg. Lower means better quality and larger files.",
        )
        parser.add_argument(
            "--preset",
            default="medium",
            help="ffmpeg H.264 preset. Defaults to medium.",
        )
        parser.add_argument(
            "--force",
            action="store_true",
            help="Recreate MP4 files even when they already exist.",
        )
        parser.add_argument(
            "--delete-source",
            action="store_true",
            help="Delete source video files after successful conversion.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Show planned conversions without running ffmpeg or updating the database.",
        )

    def handle(self, *args, **options):
        try:
            media_directory = resolve_media_directory(options["media_directory"])
            source_extensions = normalize_extensions(
                options["source_extensions"] or DEFAULT_SOURCE_EXTENSIONS
            )
            target_extension = normalize_extension(options["target_extension"])
        except ValueError as exc:
            raise CommandError(str(exc)) from exc

        if target_extension != DEFAULT_TARGET_EXTENSION:
            raise CommandError("Only .mp4 target videos are supported for now.")

        if not media_directory.exists() or not media_directory.is_dir():
            raise CommandError(f"Media directory does not exist: {media_directory}")

        try:
            check_ffmpeg_available(options["ffmpeg_binary"])
            summary = convert_theory_question_videos(
                media_directory=media_directory,
                source_extensions=source_extensions,
                target_extension=target_extension,
                options=VideoConversionOptions(
                    ffmpeg_binary=options["ffmpeg_binary"],
                    crf=options["crf"],
                    preset=options["preset"],
                    force=options["force"],
                    delete_source=options["delete_source"],
                    dry_run=options["dry_run"],
                ),
            )
        except FFmpegConversionError as exc:
            raise CommandError(str(exc)) from exc

        for line in build_missing_files_report(summary.missing_files):
            self.stdout.write(self.style.WARNING(line))

        if summary.planned_files == 0:
            self.stdout.write(self.style.SUCCESS("No theory question videos require conversion."))
            return

        if summary.dry_run:
            self.stdout.write(
                self.style.WARNING("Dry run only. Videos and database were not changed.")
            )

        self.stdout.write(self.style.SUCCESS(build_conversion_summary_message(summary)))
