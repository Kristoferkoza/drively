from __future__ import annotations

import subprocess
from pathlib import Path


class FFmpegConversionError(RuntimeError):
    pass


def check_ffmpeg_available(ffmpeg_binary: str) -> None:
    try:
        # An argv list with no shell; the binary comes from settings.
        subprocess.run(  # noqa: S603
            [ffmpeg_binary, "-version"],
            check=True,
            capture_output=True,
            text=True,
        )
    except FileNotFoundError as exc:
        msg = (
            "ffmpeg is not available. Install ffmpeg locally or rebuild the backend image "
            "with ffmpeg installed."
        )
        raise FFmpegConversionError(msg) from exc
    except subprocess.CalledProcessError as exc:
        msg = f"ffmpeg is not usable: {exc.stderr or exc.stdout}"
        raise FFmpegConversionError(msg) from exc


def convert_video(
    source_path: Path,
    target_path: Path,
    *,
    ffmpeg_binary: str,
    crf: int,
    preset: str,
) -> None:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_target_path = target_path.with_name(f"{target_path.stem}.tmp{target_path.suffix}")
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
        # An argv list with no shell; the binary comes from settings.
        subprocess.run(command, check=True, capture_output=True, text=True)  # noqa: S603
    except subprocess.CalledProcessError as exc:
        temporary_target_path.unlink(missing_ok=True)
        msg = f"Failed to convert {source_path.name}: {exc.stderr or exc.stdout}"
        raise FFmpegConversionError(msg) from exc

    temporary_target_path.replace(target_path)
