"""L26-DZ-04 slice 1/3: the driver zone can be read without an account.

Owner's ruling of 2026-08-01 (decision A3). Until now every endpoint in this app
required a session, so the content meant to bring people in was invisible to
anyone who had not already arrived, and no search engine could see it either.

Two halves are asserted, and the second one is the point: opening the content
must not open anything else. A guest reads the articles and gets none of the
state that belongs to a person, and every write is still refused.
"""

import pytest
from django.core.cache import cache
from rest_framework.test import APIClient

from .helpers import authenticated_client, create_post

pytestmark = pytest.mark.django_db

POSTS_URL = "/api/v1/driver-zone/posts/"
GLOSSARY_URL = "/api/v1/driver-zone/glossary/"
EXAM_MISTAKES_URL = "/api/v1/driver-zone/exam-mistakes/"
FILTER_OPTIONS_URL = "/api/v1/driver-zone/post-filters/"
MODERATION_QUEUE_URL = "/api/v1/driver-zone/moderation/submissions/"


@pytest.fixture(autouse=True)
def _empty_throttle_bucket():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture()
def article():
    return create_post(
        title="Jak przygotować PKK",
        content="Pełna treść przewodnika o profilu kandydata na kierowcę.",
    )


def test_a_guest_reads_the_article_listing(article):
    response = APIClient().get(POSTS_URL)

    assert response.status_code == 200
    assert "Jak przygotować PKK" in [item["title"] for item in response.data["items"]]


def test_a_guest_reads_one_article(article):
    response = APIClient().get(f"{POSTS_URL}{article.uuid}/")

    assert response.status_code == 200
    # The whole article, not a teaser. A public page that stops mid-sentence to
    # ask for an account is the thing this row exists to remove.
    assert response.data["content"] == "Pełna treść przewodnika o profilu kandydata na kierowcę."


def test_a_guest_reads_the_glossary_and_the_exam_mistakes():
    client = APIClient()

    assert client.get(GLOSSARY_URL).status_code == 200
    assert client.get(EXAM_MISTAKES_URL).status_code == 200


def test_a_guest_gets_the_filters_that_stand_above_the_listing():
    # L26-DZ-04 slice 2/3. Filters behind a login on a public listing would be
    # controls that cannot be applied.
    response = APIClient().get(f"{FILTER_OPTIONS_URL}?kind=LEGAL_UPDATE")

    assert response.status_code == 200


def test_a_guest_can_follow_an_article_to_its_source():
    # L26-DZ-04 slice 2/3. An article whose source link dead-ends is worse than
    # one that does not link at all.
    #
    # The promise is the same, the mechanism is not. The source used to be
    # reached through a counting redirect at posts/{uuid}/cta-redirect/, which
    # answered 404 to a browser because the web app serves no /api/v1/ path. The
    # address now travels in the payload and the page links straight to it, so
    # what has to hold is that a guest is given it.
    article = create_post(
        kind="LEGAL_UPDATE",
        source_url="https://isap.sejm.gov.pl/example",
    )

    response = APIClient().get(f"{POSTS_URL}{article.uuid}/")

    assert response.status_code == 200
    assert response.data["sourceUrl"] == "https://isap.sejm.gov.pl/example"


def test_a_guest_gets_the_content_and_none_of_the_state(article):
    item = APIClient().get(POSTS_URL).data["items"][0]

    # Saved, completed, reported: facts about a person, answered for somebody
    # who is not one. False rather than absent, because one serializer answers
    # both halves of the funnel and the shape must not fork.
    assert item["isSaved"] is False
    assert item["isCompleted"] is False


def test_reading_did_not_open_the_staff_endpoints():
    assert APIClient().get(MODERATION_QUEUE_URL).status_code == 401


def test_a_guest_still_cannot_write(article):
    saved = APIClient().put(f"{POSTS_URL}{article.uuid}/saved-material/")

    assert saved.status_code == 401


def test_a_signed_in_reader_still_gets_the_listing(article):
    response = authenticated_client().get(POSTS_URL)

    assert response.status_code == 200
    assert response.data["items"][0]["isSaved"] is False
