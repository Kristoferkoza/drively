"""The consent gate refuses data, not only navigation: the clients' layout redirects
do nothing against a token and curl.
"""

import pytest

from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db

ORDINARY_ENDPOINT = "/api/v1/schools/connections/"


def _user_owing(document="terms"):
    """An account current on everything but the named document; both versions are set,
    since a fresh user owes both and the test would pass for the wrong reason.
    """
    user = create_user("anna@example.com")
    user.terms_accepted_version = "0.9" if document == "terms" else CURRENT_TERMS_VERSION
    user.privacy_accepted_version = "0.9" if document == "privacy" else CURRENT_PRIVACY_VERSION
    user.save(update_fields=["terms_accepted_version", "privacy_accepted_version"])
    return user


@pytest.mark.parametrize("document", ["terms", "privacy"])
def test_an_account_owing_an_acceptance_reads_nothing(document):
    response = authenticated_client(_user_owing(document)).get(ORDINARY_ENDPOINT)

    assert response.status_code == 403
    assert response.data["code"] == "terms_not_accepted"
    assert list(response.data["pendingLegalDocuments"]) == [document]


def test_the_screen_that_fixes_it_stays_reachable():
    """Otherwise the gate is a locked room with the key inside."""
    client = authenticated_client(_user_owing())

    assert client.get("/api/v1/auth/me/").status_code == 200


def test_accepting_the_current_versions_opens_the_rest():
    user = _user_owing()
    client = authenticated_client(user)

    accepted = client.post(
        "/api/v1/auth/legal/accept/",
        {
            "documents": ["terms"],
            "versions": {"terms": CURRENT_TERMS_VERSION},
        },
        format="json",
    )

    assert accepted.status_code == 200
    assert client.get(ORDINARY_ENDPOINT).status_code == 200


def test_an_account_that_is_up_to_date_notices_nothing():
    user = create_user("bob@example.com")
    user.terms_accepted_version = CURRENT_TERMS_VERSION
    user.privacy_accepted_version = CURRENT_PRIVACY_VERSION
    user.save(update_fields=["terms_accepted_version", "privacy_accepted_version"])

    assert authenticated_client(user).get(ORDINARY_ENDPOINT).status_code == 200
