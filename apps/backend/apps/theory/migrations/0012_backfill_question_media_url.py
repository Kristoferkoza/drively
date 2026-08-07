from urllib.parse import quote

from django.conf import settings
from django.db import migrations


def build_url(filename: str) -> str:
    """Deliberately a copy of `apps.theory.media_urls.build_question_media_url`.

    A migration is a historical record and has to keep producing the same rows
    if the helper is reworked later, so it does not import it.
    """
    if not filename:
        return ""

    base = getattr(settings, "THEORY_MEDIA_BASE_URL", "").rstrip("/")
    if base:
        return f"{base}/{quote(filename, safe='')}"

    prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions").strip("/")
    media_url = str(settings.MEDIA_URL).strip("/")
    return f"/{media_url}/{prefix}/{quote(filename, safe='')}"


def backfill_media_url(apps, schema_editor):
    """Give every question with a media file the address of that file.

    Two bugs left this column unusable. Imported questions got an empty string
    whenever THEORY_MEDIA_BASE_URL was unset, which is the default, so 1711
    questions declared an image with no address. Converted videos got
    `//media/...`, which a browser reads as protocol-relative and resolves to a
    host named `media`, so all 1274 of them pointed at nothing.

    The filename survived both bugs in `media_title`, so the address is
    recomputable. Rows are rewritten rather than patched: recomputing is
    idempotent, and a deployment with a CDN base configured lands on the value
    it already had.
    """
    Question = apps.get_model("theory", "Question")

    updated = []
    for question in Question.objects.exclude(media_title="").only("id", "media_title", "media_url"):
        url = build_url(question.media_title)
        if url and url != question.media_url:
            question.media_url = url
            updated.append(question)

    if updated:
        Question.objects.bulk_update(updated, ["media_url"], batch_size=500)


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0011_answer_key_english_values"),
    ]

    operations = [
        migrations.RunPython(backfill_media_url, migrations.RunPython.noop),
    ]
