from __future__ import annotations

import subprocess
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.theory.models import MediaType, Question

DEFAULT_SOURCE_EXTENSIONS = (".wmv", ".avi", ".mpg", ".mpeg", ".mov")
DEFAULT_TARGET_EXTENSION = ".mp4"
MP4_MIME_TYPE = "video/mp4"


@dataclass(frozen=True)
class VideoConversion:
    source_title: str
    target_title: str
    source_path: Path
    target_path: Path
    question_ids: tuple[int, ...]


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
        media_directory = self._resolve_media_directory(options["media_directory"])
        source_extensions = self._normalize_extensions(
            options["source_extensions"] or DEFAULT_SOURCE_EXTENSIONS
        )
        target_extension = self._normalize_extension(options["target_extension"])

        if target_extension != ".mp4":
            raise CommandError("Only .mp4 target videos are supported for now.")

        if not media_directory.exists() or not media_directory.is_dir():
            raise CommandError(f"Media directory does not exist: {media_directory}")

        self._check_ffmpeg_available(options["ffmpeg_binary"])

        conversions = self._build_conversions(
            media_directory=media_directory,
            source_extensions=source_extensions,
            target_extension=target_extension,
        )

        if not conversions:
            self.stdout.write(self.style.SUCCESS("No theory question videos require conversion."))
            return

        converted = 0
        skipped_existing = 0
        updated_questions = 0
        deleted_sources = 0

        for conversion in conversions:
            if conversion.target_path.exists() and not options["force"]:
                skipped_existing += 1
            else:
                if not options["dry_run"]:
                    self._convert_video(
                        conversion.source_path,
                        conversion.target_path,
                        ffmpeg_binary=options["ffmpeg_binary"],
                        crf=options["crf"],
                        preset=options["preset"],
                    )
                converted += 1

            if not options["dry_run"]:
                updated_questions += self._update_questions(conversion)

                if options["delete_source"]:
                    conversion.source_path.unlink(missing_ok=True)
                    deleted_sources += 1
            else:
                updated_questions += len(conversion.question_ids)

        if options["dry_run"]:
            self.stdout.write(self.style.WARNING("Dry run only. Videos and database were not changed."))

        self.stdout.write(
            self.style.SUCCESS(
                "Converted theory question videos. "
                f"planned files: {len(conversions)}, "
                f"converted files: {converted}, "
                f"skipped existing files: {skipped_existing}, "
                f"updated questions: {updated_questions}, "
                f"deleted source files: {deleted_sources}."
            )
        )

    def _resolve_media_directory(self, value: str | None) -> Path:
        if value:
            return Path(value).expanduser().resolve()

        prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions")
        return (Path(settings.MEDIA_ROOT) / prefix).resolve()

    def _normalize_extensions(self, extensions: tuple[str, ...] | list[str]) -> tuple[str, ...]:
        return tuple(sorted({self._normalize_extension(extension) for extension in extensions}))

    def _normalize_extension(self, extension: str) -> str:
        normalized = extension.strip().lower()
        if not normalized:
            raise CommandError("Empty file extension is not allowed.")
        if not normalized.startswith("."):
            normalized = f".{normalized}"
        return normalized

    def _check_ffmpeg_available(self, ffmpeg_binary: str) -> None:
        try:
            subprocess.run(
                [ffmpeg_binary, "-version"],
                check=True,
                capture_output=True,
                text=True,
            )
        except FileNotFoundError as exc:
            raise CommandError(
                "ffmpeg is not available. Install ffmpeg locally or rebuild the backend image "
                "after applying this patch."
            ) from exc
        except subprocess.CalledProcessError as exc:
            raise CommandError(f"ffmpeg is not usable: {exc.stderr or exc.stdout}") from exc

    def _build_conversions(
        self,
        *,
        media_directory: Path,
        source_extensions: tuple[str, ...],
        target_extension: str,
    ) -> list[VideoConversion]:
        questions_by_source_title: dict[str, list[int]] = {}

        for question in Question.objects.exclude(media_title="").only("id", "media_title"):
            source_title = question.media_title.strip()
            if Path(source_title).suffix.lower() not in source_extensions:
                continue
            questions_by_source_title.setdefault(source_title, []).append(question.id)

        conversions = []
        missing_files = []

        for source_title, question_ids in sorted(questions_by_source_title.items()):
            source_path = media_directory / source_title
            if not source_path.exists():
                missing_files.append(source_title)
                continue

            target_title = f"{Path(source_title).stem}{target_extension}"
            target_path = media_directory / target_title
            conversions.append(
                VideoConversion(
                    source_title=source_title,
                    target_title=target_title,
                    source_path=source_path,
                    target_path=target_path,
                    question_ids=tuple(question_ids),
                )
            )

        if missing_files:
            self.stdout.write(self.style.WARNING("Missing source video files referenced by questions:"))
            for filename in missing_files[:30]:
                self.stdout.write(f"- {filename}")
            remaining = len(missing_files) - 30
            if remaining > 0:
                self.stdout.write(f"... and {remaining} more files.")

        return conversions

    def _convert_video(
        self,
        source_path: Path,
        target_path: Path,
        *,
        ffmpeg_binary: str,
        crf: int,
        preset: str,
    ) -> None:
        target_path.parent.mkdir(parents=True, exist_ok=True)
        temporary_target_path = target_path.with_name(
            f"{target_path.stem}.tmp{target_path.suffix}"
        )
        temporary_target_path.unlink(missing_ok=True)

        command = [
            ffmpeg_binary,
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-i",
            str(source_path),
            "-map",
            "0:v:0",
            "-map",
            "0:a?",
            "-c:v",
            "libx264",
            "-preset",
            preset,
            "-crf",
            str(crf),
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-movflags",
            "+faststart",
            str(temporary_target_path),
        ]

        try:
            subprocess.run(command, check=True, capture_output=True, text=True)
        except subprocess.CalledProcessError as exc:
            temporary_target_path.unlink(missing_ok=True)
            raise CommandError(
                f"Failed to convert {source_path.name}: {exc.stderr or exc.stdout}"
            ) from exc

        temporary_target_path.replace(target_path)

    def _update_questions(self, conversion: VideoConversion) -> int:
        media_url = self._build_media_url(conversion.target_title)

        with transaction.atomic():
            updated = Question.objects.filter(id__in=conversion.question_ids).update(
                media_type=MediaType.VIDEO,
                media_url=media_url,
                media_mime_type=MP4_MIME_TYPE,
                media_title=conversion.target_title,
            )

        return updated

    def _build_media_url(self, filename: str) -> str:
        media_base_url = getattr(settings, "THEORY_MEDIA_BASE_URL", "")
        if media_base_url:
            return f"{media_base_url.rstrip('/')}/{quote(filename, safe='')}"

        prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions").strip("/")
        media_url = settings.MEDIA_URL.rstrip("/")
        return f"/{media_url}/{prefix}/{quote(filename, safe='')}"
