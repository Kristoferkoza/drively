from urllib.parse import quote

from django.conf import settings
from django.db import migrations


def build_url(filename: str) -> str:
    """Deliberately a copy of `apps.theory.media_urls.build_question_media_url`.

    A migration is a historical record and keeps producing the same rows however the helper is reworked later.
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

    The filename survived both bugs that emptied this column, in `media_title`, so every row is recomputed rather than patched: recomputing is idempotent and a CDN deployment lands where it already was.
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
