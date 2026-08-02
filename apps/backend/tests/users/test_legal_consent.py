import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users import legal

pytestmark = pytest.mark.django_db

User = get_user_model()

REGISTRATION_PAYLOAD = {
    "email": "consent@example.com",
    "password": "StrongPass123!",
    "firstName": "Anna",
    "lastName": "Nowak",
    "birthDate": "2000-01-20",
    "phone": "+48 600 700 800",
    "confirmData": True,
    "acceptTerms": True,
    "acceptPrivacy": True,
}


def create_accepted_user(**overrides):
    now = timezone.now()
    defaults = {
        "email": "accepted@example.com",
        "password": "StrongPass123!",
        "terms_accepted_at": now,
        "privacy_accepted_at": now,
        "terms_accepted_version": legal.CURRENT_TERMS_VERSION,
        "privacy_accepted_version": legal.CURRENT_PRIVACY_VERSION,
        "email_verified_at": now,
    }
    return User.objects.create_user(**{**defaults, **overrides})


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_registration_records_the_version_next_to_the_timestamp(settings):
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

    response = APIClient().post("/api/v1/auth/register/", REGISTRATION_PAYLOAD, format="json")

    assert response.status_code == 201
    user = User.objects.get(email="consent@example.com")
    assert user.terms_accepted_version == legal.CURRENT_TERMS_VERSION
    assert user.privacy_accepted_version == legal.CURRENT_PRIVACY_VERSION
    assert user.terms_accepted_at is not None


def test_a_fresh_account_owes_nothing():
    user = create_accepted_user()

    response = authenticated_client(user).get("/api/v1/auth/me/")

    assert response.status_code == 200
    assert response.data["pendingLegalDocuments"] == []


def test_raising_the_version_in_the_source_sends_an_existing_account_back(monkeypatch):
    """The row's own test: a change in the source, not in the database."""
    user = create_accepted_user()
    monkeypatch.setattr(legal, "CURRENT_TERMS_VERSION", "2.0")
    monkeypatch.setitem(legal.CURRENT_VERSIONS, legal.TERMS_DOCUMENT, "2.0")

    response = authenticated_client(user).get("/api/v1/auth/me/")

    assert response.data["pendingLegalDocuments"] == ["terms"]
    # The privacy policy did not move, so it is not dragged along with it.
    assert response.data["privacyAcceptedVersion"] == legal.CURRENT_PRIVACY_VERSION


def test_an_account_that_accepted_before_versions_existed_owes_both():
    # Rows written before this row existed carry a timestamp and no version.
    # They read as pending rather than as agreeing to whatever is current now.
    user = create_accepted_user(terms_accepted_version="", privacy_accepted_version="")

    response = authenticated_client(user).get("/api/v1/auth/me/")

    assert response.data["pendingLegalDocuments"] == ["terms", "privacy"]


def test_accepting_records_the_current_version_and_clears_the_debt():
    user = create_accepted_user(terms_accepted_version="", privacy_accepted_version="")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/auth/legal/accept/",
        {
            "documents": ["terms", "privacy"],
            "versions": {
                "terms": legal.CURRENT_TERMS_VERSION,
                "privacy": legal.CURRENT_PRIVACY_VERSION,
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["pendingLegalDocuments"] == []
    user.refresh_from_db()
    assert user.terms_accepted_version == legal.CURRENT_TERMS_VERSION
    assert user.privacy_accepted_version == legal.CURRENT_PRIVACY_VERSION


def test_accepting_one_document_leaves_the_other_owed():
    user = create_accepted_user(terms_accepted_version="", privacy_accepted_version="")

    response = authenticated_client(user).post(
        "/api/v1/auth/legal/accept/",
        {
            "documents": ["terms"],
            "versions": {"terms": legal.CURRENT_TERMS_VERSION},
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["pendingLegalDocuments"] == ["privacy"]


def test_a_stale_client_cannot_accept_a_document_it_never_showed():
    # The whole point of the row: consent has to be to the text on the screen.
    # A bundle rendering 1.0 against a server on 2.0 is refused rather than
    # recorded as agreement to a document the person never read.
    user = create_accepted_user(terms_accepted_version="")

    response = authenticated_client(user).post(
        "/api/v1/auth/legal/accept/",
        {"documents": ["terms"], "versions": {"terms": "0.9"}},
        format="json",
    )

    assert response.status_code == 400
    assert "versions" in response.data
    user.refresh_from_db()
    assert user.terms_accepted_version == ""


def test_accepting_requires_an_account():
    response = APIClient().post(
        "/api/v1/auth/legal/accept/",
        {"documents": ["terms"], "versions": {"terms": legal.CURRENT_TERMS_VERSION}},
        format="json",
    )

    assert response.status_code == 401
