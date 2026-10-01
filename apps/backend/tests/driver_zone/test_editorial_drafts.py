"""Nothing publishes without a human: an outside agent files a draft with a shared key, and a
person accepts or rejects it. A missing or unconfigured key closes the door, because a blank
secret matching a blank header would open the intake on every deployment that forgot it.
"""

import pytest
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APIClient

from apps.driver_zone.choices import (
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.permissions import EDITORIAL_INGEST_HEADER
from tests.helpers.api import authenticated_client

from .helpers import create_moderator, create_post, create_user

pytestmark = pytest.mark.django_db

INGEST_URL = "/api/v1/driver-zone/editorial/legal-updates/"
MODERATION_QUEUE_URL = "/api/v1/driver-zone/moderation/submissions/"
POSTS_URL = "/api/v1/driver-zone/posts/"

# A value that exists only inside this file. It is not a credential of any
# environment and nothing outside the test knows it.
TEST_KEY = "klucz-tylko-do-testu-1234567890"

DRAFT = {
    "title": "Zmiana zasad okresu próbnego",
    "excerpt": "Od września zmieniają się zasady dla świeżych kierowców.",
    "content": "Pełna treść szkicu przygotowanego przez monitoring źródeł.",
    "sourceLabel": "Dziennik Ustaw",
    "sourceUrl": "https://isap.sejm.gov.pl/example",
    "legalScope": "NATIONAL",
    "legalImpactLevel": "IMPORTANT_FOR_LEARNERS",
}


@pytest.fixture(autouse=True)
def _empty_throttle_bucket():
    cache.clear()
    yield
    cache.clear()


def file_draft(key=TEST_KEY, payload=None):
    headers = {EDITORIAL_INGEST_HEADER: key} if key is not None else {}
    return APIClient().post(
        INGEST_URL,
        payload if payload is not None else DRAFT,
        format="json",
        headers=headers,
    )


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_filed_draft_lands_as_a_draft():
    response = file_draft()

    assert response.status_code == 201
    assert response.data["status"] == DriverZonePostStatus.PENDING

    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.LEGAL_UPDATE
    assert post.status == DriverZonePostStatus.PENDING
    assert post.published_at is None


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_the_caller_cannot_ask_to_be_published():
    # The shape has no `status`, so a caller that sends one is not obeyed and is
    # not refused either: the field is simply not part of what may be said.
    response = file_draft(payload={**DRAFT, "status": DriverZonePostStatus.PUBLISHED})

    assert response.status_code == 201
    assert DriverZonePost.objects.get(uuid=response.data["uuid"]).status == (
        DriverZonePostStatus.PENDING
    )


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_the_draft_is_invisible_until_a_human_accepts_it():
    file_draft()

    titles = [item["title"] for item in APIClient().get(POSTS_URL).data["items"]]

    assert DRAFT["title"] not in titles


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_the_draft_waits_in_the_moderation_queue():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redakcja@example.com"))
    queue = staff.get(MODERATION_QUEUE_URL)

    assert queue.status_code == 200
    assert str(filed.data["uuid"]) in [item["uuid"] for item in queue.data["items"]]


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_human_publishes_it_and_only_then_is_it_readable():
    filed = file_draft()
    post_uuid = filed.data["uuid"]

    staff = authenticated_client(create_moderator("redaktor@example.com"))
    decision = staff.post(
        f"/api/v1/driver-zone/moderation/submissions/{post_uuid}/resolve/",
        {"action": DriverZoneSubmissionModerationAction.PUBLISH},
        format="json",
    )

    assert decision.status_code == 200

    titles = [item["title"] for item in APIClient().get(POSTS_URL).data["items"]]
    assert DRAFT["title"] in titles


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_rejected_draft_keeps_the_reason_it_was_rejected():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor2@example.com"))
    decision = staff.post(
        f"/api/v1/driver-zone/moderation/submissions/{filed.data['uuid']}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "rejectionReason": DriverZoneSubmissionRejectionReason.LOW_QUALITY,
            "note": "Źródło opisuje projekt, a nie obowiązujący przepis.",
        },
        format="json",
    )

    assert decision.status_code == 200

    post = DriverZonePost.objects.get(uuid=filed.data["uuid"])
    assert post.status == DriverZonePostStatus.REJECTED
    # Both halves survive: the machine-readable reason and the sentence that
    # says what was actually wrong with this draft.
    assert post.rejection_reason == DriverZoneSubmissionRejectionReason.LOW_QUALITY
    assert post.moderation_note == ("Źródło opisuje projekt, a nie obowiązujący przepis.")
    assert post.status_history.filter(
        new_status=DriverZonePostStatus.REJECTED,
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
    ).exists()


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_rejection_without_a_reason_is_refused():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor3@example.com"))
    decision = staff.post(
        f"/api/v1/driver-zone/moderation/submissions/{filed.data['uuid']}/resolve/",
        {"action": DriverZoneSubmissionModerationAction.REJECT},
        format="json",
    )

    assert decision.status_code == 400
    assert DriverZonePost.objects.get(uuid=filed.data["uuid"]).status == (
        DriverZonePostStatus.PENDING
    )


# Migrations file drafts of their own, so the count is taken before and after: the claim is
# that the rejected request filed nothing, not that the table is empty.
@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_wrong_key_files_nothing():
    before = DriverZonePost.objects.count()

    response = file_draft(key="nie-ten-klucz")

    assert response.status_code == 403
    assert DriverZonePost.objects.count() == before


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_no_key_at_all_files_nothing():
    before = DriverZonePost.objects.count()

    response = file_draft(key=None)

    assert response.status_code == 403
    assert DriverZonePost.objects.count() == before


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY="")
def test_an_unconfigured_key_closes_the_door_instead_of_opening_it():
    # The one that matters. A blank expected value compared against a blank
    # header would be a match, and every deployment that forgot the variable
    # would accept drafts from anybody.
    before = DriverZonePost.objects.count()

    assert file_draft(key=None).status_code == 403
    assert file_draft(key="").status_code == 403
    assert file_draft(key="cokolwiek").status_code == 403
    assert DriverZonePost.objects.count() == before


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_moderator_corrects_a_draft_before_publishing_it():
    # The third verb of the ruling. "Request changes" hands the entry back to
    # its author, and this author has no account, so without an in-place
    # correction a draft that needed one comma had to be rejected.
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor4@example.com"))
    revision = staff.patch(
        f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/",
        {
            "title": "Okres próbny: co zmienia się od września",
            "note": "Doprecyzowany tytuł.",
        },
        format="json",
    )

    assert revision.status_code == 200
    assert revision.data["title"] == "Okres próbny: co zmienia się od września"

    post = DriverZonePost.objects.get(uuid=filed.data["uuid"])
    assert post.title == "Okres próbny: co zmienia się od września"
    # Still a draft: correcting is not accepting.
    assert post.status == DriverZonePostStatus.PENDING


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_correction_is_recorded_and_not_applied_silently():
    filed = file_draft()

    moderator = create_moderator("redaktor5@example.com")
    staff = authenticated_client(moderator)
    staff.patch(
        f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/",
        {"content": "Treść po redakcji."},
        format="json",
    )

    post = DriverZonePost.objects.get(uuid=filed.data["uuid"])
    entry = post.status_history.order_by("-created_at").first()

    assert entry.actor == moderator
    assert "content" in entry.note


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_correction_that_changes_nothing_writes_no_history():
    filed = file_draft()
    post = DriverZonePost.objects.get(uuid=filed.data["uuid"])
    entries_before = post.status_history.count()

    staff = authenticated_client(create_moderator("redaktor6@example.com"))
    response = staff.patch(
        f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/",
        {"title": DRAFT["title"]},
        format="json",
    )

    assert response.status_code == 200
    assert post.status_history.count() == entries_before


LONG_SOURCE_URL = "https://eur-lex.europa.eu/legal-content/PL/TXT/?uri=CELEX:32006L0126&qid="
LONG_SOURCE_URL += "1" * (201 - len(LONG_SOURCE_URL))


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_draft_with_a_source_url_longer_than_its_column_is_refused():
    posts_before = DriverZonePost.objects.count()

    response = file_draft(payload={**DRAFT, "sourceUrl": LONG_SOURCE_URL})

    assert response.status_code == 400
    assert "nie więcej niż 200" in response.data["sourceUrl"][0]
    assert DriverZonePost.objects.count() == posts_before


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_a_correction_with_a_source_url_longer_than_its_column_is_refused():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor-url@example.com"))
    response = staff.patch(
        f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/",
        {"sourceUrl": LONG_SOURCE_URL},
        format="json",
    )

    assert response.status_code == 400
    assert "nie więcej niż 200" in response.data["sourceUrl"][0]
    assert DriverZonePost.objects.get(uuid=filed.data["uuid"]).source_url == DRAFT["sourceUrl"]


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_an_empty_correction_is_refused():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor7@example.com"))
    response = staff.patch(
        f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/",
        {"note": "Bez zmian."},
        format="json",
    )

    assert response.status_code == 400


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_only_a_moderator_may_correct_a_draft():
    filed = file_draft()
    url = f"{MODERATION_QUEUE_URL}{filed.data['uuid']}/revise/"

    anonymous = APIClient().patch(url, {"title": "Przejęte"}, format="json")

    reader = authenticated_client(create_user("kursant@example.com"))
    signed_in = reader.patch(url, {"title": "Przejęte"}, format="json")

    assert anonymous.status_code == 401
    assert signed_in.status_code == 403
    assert DriverZonePost.objects.get(uuid=filed.data["uuid"]).title == DRAFT["title"]


@override_settings(DRIVER_ZONE_EDITORIAL_INGEST_KEY=TEST_KEY)
def test_the_queue_says_which_entries_the_agent_filed():
    filed = file_draft()

    staff = authenticated_client(create_moderator("redaktor8@example.com"))
    item = next(
        entry
        for entry in staff.get(MODERATION_QUEUE_URL).data["items"]
        if entry["uuid"] == str(filed.data["uuid"])
    )

    assert item["isEditorialDraft"] is True


def test_a_human_submission_is_not_marked_as_an_editorial_draft():
    author = create_user("autor@example.com")
    post = create_post(
        author=author,
        author_name="Adam Instruktor",
        status=DriverZonePostStatus.PENDING,
    )

    staff = authenticated_client(create_moderator("redaktor9@example.com"))
    item = next(
        entry
        for entry in staff.get(MODERATION_QUEUE_URL).data["items"]
        if entry["uuid"] == str(post.uuid)
    )

    assert item["isEditorialDraft"] is False


def test_the_september_2026_drafts_wait_for_a_human():
    # `driver_zone/0042` files two entries about the probationary period. A
    # migration that published them would walk around decision E1, so the point
    # of this test is the status, not the text.
    drafts = DriverZonePost.objects.filter(
        uuid__in=[
            "0c1a3f52-6f1e-4a1b-9f2e-2b6c1f9d4a01",
            "0c1a3f52-6f1e-4a1b-9f2e-2b6c1f9d4a02",
        ]
    )

    assert drafts.count() == 2
    for draft in drafts:
        assert draft.status == DriverZonePostStatus.PENDING
        assert draft.kind == DriverZonePostKind.LEGAL_UPDATE
        assert draft.published_at is None
        assert draft.author is None
        assert draft.effective_from.isoformat() == "2026-09-04"
        assert draft.content
        assert draft.tags.filter(slug="po-egzaminie").exists()
