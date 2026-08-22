from datetime import timedelta

import pytest
from django.core.exceptions import ValidationError
from django.utils import timezone

from apps.theory.catalog_manifest import refresh_release_metadata
from apps.theory.importers import import_theory_questions
from apps.theory.importers.dtos import ImportedTheoryQuestion
from apps.theory.models import CatalogReleaseStatus, Question, QuestionCatalogRelease

pytestmark = pytest.mark.django_db


def test_version_must_look_like_a_ministry_catalog_version():
    release = QuestionCatalogRelease(version="lipiec 2026")

    with pytest.raises(ValidationError):
        release.full_clean()


def test_current_returns_the_newest_published_release():
    QuestionCatalogRelease.objects.create(
        version="2026-01",
        status=CatalogReleaseStatus.SUPERSEDED,
        published_at=timezone.now() - timedelta(days=200),
    )
    newest = QuestionCatalogRelease.objects.create(
        version="2026-07",
        status=CatalogReleaseStatus.PUBLISHED,
        published_at=timezone.now(),
    )

    assert QuestionCatalogRelease.objects.current() == newest


def test_current_ignores_drafts():
    QuestionCatalogRelease.objects.create(
        version="2026-07",
        status=CatalogReleaseStatus.DRAFT,
        published_at=timezone.now(),
    )

    assert QuestionCatalogRelease.objects.current() is None


def make_import_question(external_id="1", text="Czy możesz jechać dalej?"):
    return ImportedTheoryQuestion(
        external_id=external_id,
        scope="basic",
        points=3,
        category="road-rules",
        license_categories=["B"],
        text=text,
        correct_answer="YES",
        options=[
            {"key": "YES", "label": "Tak", "order": 0},
            {"key": "NO", "label": "Nie", "order": 1},
        ],
        media_type="",
        media_url="",
        media_mime_type="",
        media_title="",
        media_alt="",
    )


def test_import_publishes_the_named_release():
    import_theory_questions(
        [make_import_question()],
        release_version="2026-07",
        source_file_name="KATALOG_072026.xlsx",
    )

    release = QuestionCatalogRelease.objects.get(version="2026-07")
    assert release.status == CatalogReleaseStatus.PUBLISHED
    assert release.source_file_name == "KATALOG_072026.xlsx"
    assert release.question_count == 1
    assert release.published_at is not None


def test_import_supersedes_the_previous_release():
    import_theory_questions([make_import_question()], release_version="2026-01")
    import_theory_questions([make_import_question()], release_version="2026-07")

    previous = QuestionCatalogRelease.objects.get(version="2026-01")
    assert previous.status == CatalogReleaseStatus.SUPERSEDED
    assert QuestionCatalogRelease.objects.current().version == "2026-07"


def test_import_fills_the_content_hash():
    import_theory_questions([make_import_question()], release_version="2026-07")

    assert Question.objects.get(external_id="1").content_hash != ""


def test_reimporting_identical_content_keeps_the_same_hash():
    import_theory_questions([make_import_question()], release_version="2026-07")
    first = Question.objects.get(external_id="1").content_hash

    import_theory_questions([make_import_question()], release_version="2026-08")

    assert Question.objects.get(external_id="1").content_hash == first


def test_editing_the_text_changes_the_hash():
    import_theory_questions([make_import_question()], release_version="2026-07")
    first = Question.objects.get(external_id="1").content_hash

    import_theory_questions(
        [make_import_question(text="Zupełnie inne pytanie")],
        release_version="2026-08",
    )

    assert Question.objects.get(external_id="1").content_hash != first


def test_refresh_repairs_the_hash_after_media_urls_change():
    """The documented sequence rewrites media_url twice after the import.

    sync_theory_question_media fills the address in and the video conversion
    repoints it to .mp4. A hash left at its import-time value would tell a device
    that nothing changed while the address it holds no longer resolves.
    """
    import_theory_questions([make_import_question()], release_version="2026-07")
    before = Question.objects.get(external_id="1").content_hash

    Question.objects.filter(external_id="1").update(
        media_url="/media/theory/questions/clip.mp4", media_type="video"
    )
    changed, _ = refresh_release_metadata()

    assert changed == 1
    assert Question.objects.get(external_id="1").content_hash != before


def test_refresh_measures_the_bundle_after_the_import():
    """Import deliberately leaves the size unset, because media are not in yet."""
    import_theory_questions([make_import_question()], release_version="2026-07")
    assert QuestionCatalogRelease.objects.get(version="2026-07").text_bundle_bytes == {}

    refresh_release_metadata()

    assert QuestionCatalogRelease.objects.get(version="2026-07").text_bundle_bytes["B"] > 0


def test_refresh_without_a_published_release_raises():
    QuestionCatalogRelease.objects.all().delete()

    with pytest.raises(QuestionCatalogRelease.DoesNotExist):
        refresh_release_metadata()
