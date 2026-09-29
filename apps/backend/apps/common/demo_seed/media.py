from __future__ import annotations

import hashlib
from io import BytesIO
from typing import cast

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from PIL import Image, ImageDraw, ImageFont

DEMO_MEDIA_PREFIX = "demo-media"


def save_demo_avatar(*, user_key: str, first_name: str, last_name: str) -> str:
    initials = f"{first_name[:1]}{last_name[:1]}".upper()
    return save_demo_image(
        path=f"{DEMO_MEDIA_PREFIX}/avatars/{user_key}.webp",
        size=(512, 512),
        label=initials,
        seed=user_key,
        variant="avatar",
    )


def save_demo_school_logo(*, school_key: str, school_name: str) -> str:
    initials = "".join(part[:1] for part in school_name.split()[:2]).upper() or "OS"
    return save_demo_image(
        path=f"{DEMO_MEDIA_PREFIX}/school-logos/{school_key}.webp",
        size=(512, 512),
        label=initials[:3],
        seed=school_key,
        variant="logo",
    )


def save_demo_school_cover(*, school_key: str, school_name: str) -> str:
    return save_demo_image(
        path=f"{DEMO_MEDIA_PREFIX}/school-covers/{school_key}.webp",
        size=(1280, 720),
        label=school_name[:38],
        seed=school_key,
        variant="cover",
    )


def save_demo_image(
    *, path: str, size: tuple[int, int], label: str, seed: str, variant: str
) -> str:
    image = Image.new("RGB", size, color=palette(seed)[0])
    draw = ImageDraw.Draw(image)
    draw_demo_background(draw, size, seed=seed, variant=variant)
    draw_centered_label(draw, size, label)

    output = BytesIO()
    image.save(output, format="WEBP", quality=86, method=6)

    if default_storage.exists(path):
        default_storage.delete(path)
    saved_path = default_storage.save(path, ContentFile(output.getvalue()))
    return default_storage.url(saved_path)


def palette(seed: str) -> tuple[tuple[int, int, int], tuple[int, int, int]]:
    digest = hashlib.sha256(seed.encode("utf-8")).digest()
    base = cast("tuple[int, int, int]", tuple(64 + channel % 96 for channel in digest[:3]))
    accent = cast("tuple[int, int, int]", tuple(128 + channel % 96 for channel in digest[3:6]))
    return base, accent


def draw_demo_background(
    draw: ImageDraw.ImageDraw,
    size: tuple[int, int],
    *,
    seed: str,
    variant: str,
) -> None:
    width, height = size
    base, accent = palette(seed)
    draw.rectangle((0, 0, width, height), fill=base)

    if variant == "cover":
        draw.rectangle((0, height * 2 // 3, width, height), fill=accent)
        for index in range(7):
            offset = index * width // 6
            draw.line(
                (offset - width // 3, height, offset + width // 5, 0),
                fill=blend(base, accent, 0.55),
                width=14,
            )
    else:
        margin = width // 10
        draw.rounded_rectangle(
            (margin, margin, width - margin, height - margin),
            radius=width // 8,
            outline=accent,
            width=width // 24,
        )
        draw.ellipse(
            (width // 6, height // 6, width * 5 // 6, height * 5 // 6),
            outline=blend(base, accent, 0.5),
            width=width // 28,
        )


def draw_centered_label(draw: ImageDraw.ImageDraw, size: tuple[int, int], label: str) -> None:
    width, height = size
    font = ImageFont.load_default(size=max(32, min(size) // 8))
    bbox = draw.textbbox((0, 0), label, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    padding_x = min(size) // 14
    padding_y = min(size) // 18
    x = (width - text_width) // 2
    y = (height - text_height) // 2
    draw.rounded_rectangle(
        (
            x - padding_x,
            y - padding_y,
            x + text_width + padding_x,
            y + text_height + padding_y,
        ),
        radius=min(size) // 18,
        fill=(255, 255, 255),
    )
    draw.text((x, y), label, fill=(24, 24, 27), font=font)


def blend(
    first: tuple[int, int, int],
    second: tuple[int, int, int],
    ratio: float,
) -> tuple[int, int, int]:
    return cast(
        "tuple[int, int, int]",
        tuple(int(a * (1 - ratio) + b * ratio) for a, b in zip(first, second, strict=False)),
    )
