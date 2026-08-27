import io
from pathlib import Path

import pytest
from django.core.management import call_command
from PIL import Image

from apps.theory.media_conversion.mobile_variants import build_mobile_variant_title
from apps.theory.models import Question

pytestmark = pytest.mark.django_db


def make_source_image(directory, name="sign.jpg", size=(2400, 1800), color=(120, 140, 160)):
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / name
    Image.new("RGB", size, color=color).save(path, format="JPEG", quality=95)
    return path


def make_question(media_title, *, media_type="image", external_id="q-media"):
    return Question.objects.create(
        external_id=external_id,
        scope="basic",
        points=3,
        text="Pytanie z materiałem",
        correct_answer="YES",
        media_type=media_type,
        media_title=media_title,
        media_url=f"/media/theory/questions/{media_title}",
    )


def variant_path(directory, external_id="q-media"):
    """Where the variant landed, read from the row rather than guessed.

    The built name carries a content hash, so a test cannot spell it out. Asking
    the row is also what a client does: the manifest publishes this address.
    """
    question = Question.objects.get(external_id=external_id)
    return directory / Path(question.mobile_media_url).name


def test_variant_title_is_deterministic_per_media_type():
    assert build_mobile_variant_title("clip.wmv", media_type="video") == "clip-mobile.mp4"
    assert build_mobile_variant_title("sign.JPG", media_type="image") == "sign-mobile.webp"


def test_building_an_image_variant_shrinks_it_and_records_the_size(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    source = make_source_image(directory)
    question = make_question("sign.jpg")

    call_command("build_theory_mobile_media", str(directory))

    question.refresh_from_db()
    variant = variant_path(directory)
    assert variant.exists()
    assert question.mobile_media_bytes == variant.stat().st_size
    assert question.mobile_media_url.startswith("/media/theory/questions/sign-mobile-")
    assert question.mobile_media_url.endswith(".webp")
    # The point of the variant is that it is smaller than what the ministry ships.
    assert variant.stat().st_size < source.stat().st_size


def test_a_variant_is_never_wider_than_the_phone_needs(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory, size=(4032, 3024))
    make_question("sign.jpg")

    call_command("build_theory_mobile_media", str(directory))

    with Image.open(variant_path(directory)) as variant:
        assert max(variant.size) == 1080


def test_a_small_source_is_re_encoded_rather_than_upscaled(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory, size=(320, 240))
    make_question("sign.jpg")

    call_command("build_theory_mobile_media", str(directory))

    with Image.open(variant_path(directory)) as variant:
        assert variant.size == (320, 240)


def test_rerunning_skips_work_already_done(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory)
    make_question("sign.jpg")
    call_command("build_theory_mobile_media", str(directory))
    built = variant_path(directory)
    first_mtime = built.stat().st_mtime_ns

    out = io.StringIO()
    call_command("build_theory_mobile_media", str(directory), stdout=out)

    assert variant_path(directory) == built
    assert built.stat().st_mtime_ns == first_mtime
    assert "skipped existing: 1" in out.getvalue()


def test_a_question_whose_source_is_missing_is_reported_not_crashed(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    directory.mkdir(parents=True)
    make_question("absent.jpg")

    out = io.StringIO()
    call_command("build_theory_mobile_media", str(directory), stdout=out)

    assert "missing sources: 1" in out.getvalue()
    assert Question.objects.get(external_id="q-media").mobile_media_url == ""


def test_dry_run_writes_neither_file_nor_row(tmp_path, settings):
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory)
    make_question("sign.jpg")

    call_command("build_theory_mobile_media", str(directory), "--dry-run")

    assert list(directory.glob("sign-mobile*")) == []
    assert Question.objects.get(external_id="q-media").mobile_media_bytes == 0


def test_limit_bounds_a_dry_run_too(tmp_path, settings):
    """--limit is what somebody reaches for to preview a partial run.

    The check used to sit inside the write branch, which a dry run skips, so the
    flag silently did nothing in the one mode where it is most useful.
    """
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    for index in range(3):
        make_source_image(directory, name=f"sign-{index}.jpg", size=(400, 300))
        make_question(f"sign-{index}.jpg", external_id=f"q-{index}")

    out = io.StringIO()
    call_command(
        "build_theory_mobile_media", str(directory), "--dry-run", "--limit", "1", stdout=out
    )

    assert "built: 1" in out.getvalue()


def test_a_rotated_source_is_uprighted(tmp_path, settings):
    """A photo flagged as rotated must not reach the phone sideways."""
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    directory.mkdir(parents=True, exist_ok=True)
    source = directory / "sign.jpg"
    image = Image.new("RGB", (400, 200), color=(10, 20, 30))
    exif = image.getexif()
    exif[274] = 6  # rotate 90 degrees clockwise
    image.save(source, format="JPEG", exif=exif)
    make_question("sign.jpg")

    call_command("build_theory_mobile_media", str(directory))

    with Image.open(variant_path(directory)) as variant:
        assert variant.size == (200, 400)


def test_a_rebuilt_variant_gets_a_new_name_so_phones_fetch_it(tmp_path, settings):
    """A phone decides what to download by name.

    A variant rebuilt under its old name would never reach a device that already
    holds the previous one, which is the whole point of the content hash.
    """
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory, size=(1200, 900))
    make_question("sign.jpg")
    call_command("build_theory_mobile_media", str(directory))
    first = variant_path(directory)

    # The ministry replaces the picture, keeping its file name.
    make_source_image(directory, size=(1200, 900), color=(10, 200, 30))
    call_command("build_theory_mobile_media", str(directory), "--force")
    second = variant_path(directory)

    assert second != first
    assert second.exists()
    # The superseded file is gone: nothing declares it and it would only grow
    # the media directory with every rebuild.
    assert not first.exists()


def test_rebuilding_the_same_picture_keeps_the_same_name(tmp_path, settings):
    """The other half of the promise: unchanged media is not re-downloaded."""
    settings.MEDIA_ROOT = str(tmp_path)
    directory = tmp_path / "theory" / "questions"
    make_source_image(directory, size=(1200, 900))
    make_question("sign.jpg")
    call_command("build_theory_mobile_media", str(directory))
    first = variant_path(directory)

    call_command("build_theory_mobile_media", str(directory), "--force")

    assert variant_path(directory) == first
