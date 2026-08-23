import pytest
from django.utils import timezone

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentProduct
from apps.theory.catalog_manifest import build_catalog_manifest, refresh_release_metadata
from apps.theory.importers import import_theory_questions
from apps.theory.models import (
    CatalogReleaseStatus,
    LicenseCategory,
    Question,
    QuestionCatalogRelease,
    QuestionOption,
)
from tests.helpers.api import authenticated_client
from tests.theory.test_catalog_release import make_import_question

pytestmark = pytest.mark.django_db


@pytest.fixture
def published_release():
    return QuestionCatalogRelease.objects.create(
        version="2026-07",
        status=CatalogReleaseStatus.PUBLISHED,
        published_at=timezone.now(),
    )


def make_question(external_id, *, media_type="", media_bytes=0, is_active=True):
    """media_bytes lands on the mobile variant: that is the copy clients fetch."""
    category, _ = LicenseCategory.objects.get_or_create(
        code="B", defaults={"name": "Kategoria B", "order": 6}
    )
    question = Question.objects.create(
        external_id=external_id,
        scope="basic",
        points=3,
        text=f"Pytanie {external_id}",
        correct_answer="YES",
        content_hash=f"hash{external_id}",
        is_active=is_active,
        media_type=media_type,
        media_url=f"/media/theory/questions/{external_id}.bin" if media_type else "",
        mobile_media_url=(
            f"/media/theory/questions/{external_id}-mobile.bin" if media_type else ""
        ),
        mobile_media_bytes=media_bytes,
    )
    question.license_categories.add(category)
    QuestionOption.objects.create(question=question, key="YES", label="Tak", order=0)
    QuestionOption.objects.create(question=question, key="NO", label="Nie", order=1)
    return question


def test_manifest_lists_every_active_question_with_its_hash(published_release):
    make_question("q1")
    make_question("q2")

    manifest = build_catalog_manifest(license_category="B", access_expires_at=None)

    assert {entry["id"] for entry in manifest["questions"]} == {"q1", "q2"}
    assert manifest["questions"][0]["contentHash"] == "hashq1"


def test_manifest_omits_deactivated_questions(published_release):
    make_question("q1")
    make_question("withdrawn", is_active=False)

    manifest = build_catalog_manifest(license_category="B", access_expires_at=None)

    assert {entry["id"] for entry in manifest["questions"]} == {"q1"}


def test_layers_report_counts_and_bytes(published_release):
    make_question("text-only")
    make_question("with-image", media_type="image", media_bytes=1000)
    make_question("with-video", media_type="video", media_bytes=50000)

    manifest = build_catalog_manifest(license_category="B", access_expires_at=None)

    assert manifest["layers"]["text"]["questionCount"] == 3
    assert manifest["layers"]["images"]["questionCount"] == 1
    assert manifest["layers"]["images"]["bytes"] == 1000
    assert manifest["layers"]["videos"]["questionCount"] == 1
    assert manifest["layers"]["videos"]["bytes"] == 50000


def test_manifest_carries_the_release_version(published_release):
    make_question("q1")

    manifest = build_catalog_manifest(license_category="B", access_expires_at=None)

    assert manifest["release"]["version"] == "2026-07"


def test_manifest_carries_the_exam_blueprint(published_release):
    make_question("q1")

    manifest = build_catalog_manifest(license_category="B", access_expires_at=None)

    assert manifest["exam"]["passScore"] == 68
    assert sum(entry["count"] for entry in manifest["exam"]["blueprint"]) == 32


def test_manifest_carries_the_access_expiry(published_release):
    make_question("q1")
    expiry = timezone.now()

    manifest = build_catalog_manifest(license_category="B", access_expires_at=expiry)

    assert manifest["accessExpiresAt"] == expiry.isoformat()


def test_manifest_without_a_published_release_raises():
    QuestionCatalogRelease.objects.all().delete()

    with pytest.raises(QuestionCatalogRelease.DoesNotExist):
        build_catalog_manifest(license_category="B", access_expires_at=None)


MANIFEST_URL = "/api/v1/theory/catalog/manifest/"
BUNDLE_URL = "/api/v1/theory/catalog/bundle/"


def grant_theory_access(user):
    PaymentEntitlement.objects.create(
        user=user,
        product=PaymentProduct.objects.get(code="theory-access"),
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Pełny dostęp do nauki teorii",
    )


def test_manifest_requires_theory_access(user, published_release):
    make_question("q1")

    response = authenticated_client(user).get(MANIFEST_URL, {"licenseCategory": "B"})

    assert response.status_code == 403


def test_manifest_is_served_to_a_paying_user(user, published_release):
    make_question("q1")
    grant_theory_access(user)

    response = authenticated_client(user).get(MANIFEST_URL, {"licenseCategory": "B"})

    assert response.status_code == 200
    assert response.data["release"]["version"] == "2026-07"
    assert response["ETag"] != ""


def test_unchanged_manifest_answers_not_modified(user, published_release):
    make_question("q1")
    grant_theory_access(user)
    client = authenticated_client(user)
    first = client.get(MANIFEST_URL, {"licenseCategory": "B"})

    second = client.get(
        MANIFEST_URL,
        {"licenseCategory": "B"},
        HTTP_IF_NONE_MATCH=first["ETag"],
    )

    assert second.status_code == 304


def test_withdrawing_a_question_changes_the_etag(user, published_release):
    make_question("q1")
    withdrawn = make_question("q2")
    grant_theory_access(user)
    client = authenticated_client(user)
    first = client.get(MANIFEST_URL, {"licenseCategory": "B"})

    Question.objects.filter(pk=withdrawn.pk).update(is_active=False)
    second = client.get(MANIFEST_URL, {"licenseCategory": "B"})

    assert second["ETag"] != first["ETag"]
    assert {entry["id"] for entry in second.data["questions"]} == {"q1"}


def test_manifest_without_a_release_answers_not_found(user):
    QuestionCatalogRelease.objects.all().delete()
    make_question("q1")
    grant_theory_access(user)

    response = authenticated_client(user).get(MANIFEST_URL, {"licenseCategory": "B"})

    assert response.status_code == 404


def test_bundle_requires_theory_access(user, published_release):
    make_question("q1")

    response = authenticated_client(user).get(BUNDLE_URL, {"licenseCategory": "B"})

    assert response.status_code == 403


def test_bundle_carries_the_full_question_content(user, published_release):
    make_question("q1")
    grant_theory_access(user)

    response = authenticated_client(user).get(BUNDLE_URL, {"licenseCategory": "B"})

    assert response.status_code == 200
    question = response.data["questions"][0]
    assert question["id"] == "q1"
    assert question["text"] == "Pytanie q1"
    assert question["correctAnswer"] == "YES"
    assert [option["key"] for option in question["options"]] == ["YES", "NO"]
    assert question["contentHash"] == "hashq1"


def test_bundle_omits_deactivated_questions(user, published_release):
    make_question("q1")
    make_question("withdrawn", is_active=False)
    grant_theory_access(user)

    response = authenticated_client(user).get(BUNDLE_URL, {"licenseCategory": "B"})

    assert {entry["id"] for entry in response.data["questions"]} == {"q1"}


def test_manifest_reports_a_measured_text_layer_size(user):
    # The size lands with the refresh that closes the import sequence, not with
    # the import itself: media URLs are not written yet at that point.
    import_theory_questions([make_import_question()], release_version="2026-07")
    refresh_release_metadata()
    grant_theory_access(user)

    response = authenticated_client(user).get(MANIFEST_URL, {"licenseCategory": "B"})

    assert response.data["layers"]["text"]["bytes"] > 0
