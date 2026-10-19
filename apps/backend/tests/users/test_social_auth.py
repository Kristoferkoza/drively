from datetime import date
from urllib.parse import parse_qs, urlparse

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.utils import timezone
from google.auth.exceptions import TransportError
from rest_framework.test import APIClient

from apps.schools.models import SchoolReview
from apps.users.models import (
    SocialAccount,
    SocialAuthProvider,
    SocialAuthToken,
    SocialAuthTokenKind,
)
from apps.users.serializers.birth_date import MAX_BIRTH_AGE_YEARS
from apps.users.services import social_auth as social_auth_service
from apps.users.services.social_auth import (
    SocialOAuthError,
    SocialProfile,
    SocialProviderConfig,
)
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


def configure_social_auth(settings):
    settings.DEBUG = True
    settings.FRONTEND_APP_URL = "http://frontend.test"
    settings.GOOGLE_OAUTH_CLIENT_ID = "google-client-id"
    settings.GOOGLE_OAUTH_CLIENT_SECRET = "google-client-secret"
    settings.GOOGLE_OAUTH_REDIRECT_URI = ""
    settings.FACEBOOK_OAUTH_CLIENT_ID = "facebook-client-id"
    settings.FACEBOOK_OAUTH_CLIENT_SECRET = "facebook-client-secret"
    settings.FACEBOOK_OAUTH_REDIRECT_URI = ""
    settings.SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES = 10
    settings.OAUTH_STATE_MAX_AGE_SECONDS = 300


def get_redirect_query(response):
    return parse_qs(urlparse(response["Location"]).query)


def start_google_flow(client):
    response = client.get("/api/v1/auth/oauth/google/login/")
    assert response.status_code == 302
    assert response["Location"].startswith("https://accounts.google.com/o/oauth2/v2/auth")
    return get_redirect_query(response)["state"][0]


def mock_google_profile(
    monkeypatch,
    *,
    email="social-driver@example.com",
    provider_user_id="google-123",
    avatar_url="https://example.com/google-avatar.png",
):
    def exchange_code_for_social_profile(*, provider, code, redirect_uri):
        assert provider == SocialAuthProvider.GOOGLE
        assert code == "provider-code"
        assert redirect_uri.endswith("/api/v1/auth/oauth/google/callback/")
        return SocialProfile(
            provider=SocialAuthProvider.GOOGLE,
            provider_user_id=provider_user_id,
            email=email,
            first_name="Anna",
            last_name="Google",
            avatar_url=avatar_url,
        )

    monkeypatch.setattr(
        "apps.users.api.social_auth.exchange_code_for_social_profile",
        exchange_code_for_social_profile,
    )


def finish_google_callback(client, state):
    return client.get(
        "/api/v1/auth/oauth/google/callback/",
        {"code": "provider-code", "state": state},
    )


def start_facebook_flow(client):
    response = client.get("/api/v1/auth/oauth/facebook/login/")
    assert response.status_code == 302
    assert response["Location"].startswith("https://www.facebook.com/v25.0/dialog/oauth")
    query = get_redirect_query(response)
    assert query["scope"] == ["email,public_profile"]
    return query["state"][0]


def mock_facebook_profile(monkeypatch):
    def exchange_code_for_social_profile(*, provider, code, redirect_uri):
        assert provider == SocialAuthProvider.FACEBOOK
        assert code == "provider-code"
        assert redirect_uri.endswith("/api/v1/auth/oauth/facebook/callback/")
        return SocialProfile(
            provider=SocialAuthProvider.FACEBOOK,
            provider_user_id="facebook-123",
            email="facebook-driver@example.com",
            first_name="Filip",
            last_name="Facebook",
            avatar_url="https://example.com/facebook-avatar.png",
        )

    monkeypatch.setattr(
        "apps.users.api.social_auth.exchange_code_for_social_profile",
        exchange_code_for_social_profile,
    )


def finish_facebook_callback(client, state):
    return client.get(
        "/api/v1/auth/oauth/facebook/callback/",
        {"code": "provider-code", "state": state},
    )


def test_google_exchange_rejects_inconsistent_email(settings, monkeypatch):
    configure_social_auth(settings)

    def request_json(url, **kwargs):
        if url == social_auth_service.GOOGLE_TOKEN_URL:
            return {"access_token": "access-token", "id_token": "id-token"}
        return {
            "sub": "google-123",
            "email": "userinfo@example.com",
            "email_verified": True,
        }

    monkeypatch.setattr(social_auth_service, "request_json", request_json)
    monkeypatch.setattr(
        social_auth_service,
        "verify_google_id_token",
        lambda token, client_id: {
            "sub": "google-123",
            "email": "claims@example.com",
            "email_verified": True,
        },
    )

    with pytest.raises(SocialOAuthError, match="niespójny adres"):
        social_auth_service.exchange_google_code(
            SocialProviderConfig(
                provider=SocialAuthProvider.GOOGLE,
                client_id="google-client-id",
                client_secret="google-client-secret",
                redirect_uri="http://testserver/api/v1/auth/oauth/google/callback/",
            ),
            "provider-code",
        )


def test_google_certificates_are_fetched_with_the_oauth_timeout_and_a_failure_is_a_provider_error(
    settings, monkeypatch
):
    settings.OAUTH_HTTP_TIMEOUT_SECONDS = 5
    seen = {}

    def unreachable(self, url, method="GET", body=None, headers=None, timeout=120, **kwargs):
        seen["timeout"] = timeout
        raise TransportError("certificates unreachable")

    def verify_oauth2_token(token, request, audience):
        # What the library does first: fetch the signing certificates.
        return request("https://www.googleapis.com/oauth2/v1/certs", method="GET")

    monkeypatch.setattr(social_auth_service.google_requests.Request, "__call__", unreachable)
    monkeypatch.setattr(
        social_auth_service.google_id_token, "verify_oauth2_token", verify_oauth2_token
    )

    with pytest.raises(SocialOAuthError, match="połączyć z Google"):
        social_auth_service.verify_google_id_token("id-token", "google-client-id")

    assert seen["timeout"] == 5


def test_an_unreachable_google_ends_the_callback_in_a_provider_error_redirect(
    settings, monkeypatch
):
    configure_social_auth(settings)
    monkeypatch.setattr(
        social_auth_service,
        "request_json",
        lambda url, **kwargs: {"access_token": "access-token", "id_token": "id-token"},
    )

    def unreachable(*args, **kwargs):
        raise TransportError("certificates unreachable")

    monkeypatch.setattr(social_auth_service.google_id_token, "verify_oauth2_token", unreachable)
    client = APIClient()
    state = start_google_flow(client)

    response = finish_google_callback(client, state)

    assert response.status_code == 302
    assert "provider_error" in response["Location"]
    assert not SocialAccount.objects.exists()


def test_social_oauth_start_redirects_to_google_with_state_cookie(settings):
    configure_social_auth(settings)
    client = APIClient()

    state = start_google_flow(client)

    assert state
    assert settings.OAUTH_STATE_COOKIE_NAME in client.cookies
    assert client.cookies[settings.OAUTH_STATE_COOKIE_NAME]["httponly"]


def test_google_callback_creates_onboarding_token_without_partial_user(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(monkeypatch)
    client = APIClient()
    state = start_google_flow(client)

    response = finish_google_callback(client, state)

    assert response.status_code == 302
    assert response["Location"].startswith(
        "http://frontend.test/rejestracja/social/uzupelnij/start?token="
    )
    assert not get_user_model().objects.filter(email="social-driver@example.com").exists()
    token = SocialAuthToken.objects.get(email="social-driver@example.com")
    assert token.kind == SocialAuthTokenKind.ONBOARDING
    assert token.provider == SocialAuthProvider.GOOGLE
    assert token.used_at is None


def test_facebook_callback_creates_onboarding_token_without_partial_user(settings, monkeypatch):
    configure_social_auth(settings)
    mock_facebook_profile(monkeypatch)
    client = APIClient()
    state = start_facebook_flow(client)

    response = finish_facebook_callback(client, state)

    assert response.status_code == 302
    assert response["Location"].startswith(
        "http://frontend.test/rejestracja/social/uzupelnij/start?token="
    )
    assert not get_user_model().objects.filter(email="facebook-driver@example.com").exists()
    token = SocialAuthToken.objects.get(email="facebook-driver@example.com")
    assert token.kind == SocialAuthTokenKind.ONBOARDING
    assert token.provider == SocialAuthProvider.FACEBOOK
    assert token.used_at is None


def test_social_onboarding_preview_and_complete_creates_verified_user(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(monkeypatch)
    client = APIClient()
    state = start_google_flow(client)
    callback_response = finish_google_callback(client, state)
    raw_token = get_redirect_query(callback_response)["token"][0]

    preview_response = client.post(
        "/api/v1/auth/oauth/onboarding/preview/",
        {"token": raw_token},
        format="json",
    )

    assert preview_response.status_code == 200
    assert preview_response.data == {
        "provider": SocialAuthProvider.GOOGLE,
        "email": "social-driver@example.com",
        "firstName": "Anna",
        "lastName": "Google",
        "avatarUrl": "https://example.com/google-avatar.png",
        "lockedFields": ["email", "firstName", "lastName"],
    }

    complete_response = client.post(
        "/api/v1/auth/oauth/onboarding/complete/",
        {
            "token": raw_token,
            "firstName": "Ignored",
            "lastName": "Ignored",
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert complete_response.status_code == 200
    assert complete_response.data["access"]
    assert complete_response.data["refresh"]
    assert complete_response.data["user"]["email"] == "social-driver@example.com"
    assert complete_response.data["user"]["firstName"] == "Anna"
    assert complete_response.data["user"]["lastName"] == "Google"

    user = get_user_model().objects.get(email="social-driver@example.com")
    assert user.email_verified_at is not None
    assert user.has_usable_password() is False
    assert str(user.birth_date) == "2000-01-20"
    assert SocialAccount.objects.get(user=user).provider_user_id == "google-123"

    token = SocialAuthToken.objects.get(email="social-driver@example.com")
    assert token.used_at is not None


def test_social_onboarding_rejects_birth_date_older_than_typo_guard(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(monkeypatch)
    client = APIClient()
    state = start_google_flow(client)
    callback_response = finish_google_callback(client, state)
    raw_token = get_redirect_query(callback_response)["token"][0]
    too_old_birth_date = date(
        timezone.localdate().year - MAX_BIRTH_AGE_YEARS - 1,
        1,
        1,
    )

    response = client.post(
        "/api/v1/auth/oauth/onboarding/complete/",
        {
            "token": raw_token,
            "firstName": "Ignored",
            "lastName": "Ignored",
            "birthDate": too_old_birth_date.isoformat(),
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["birthDate"][0] == (
        f"Podaj datę urodzenia nie starszą niż {MAX_BIRTH_AGE_YEARS} lat."
    )
    assert not get_user_model().objects.filter(email="social-driver@example.com").exists()


def test_social_login_for_existing_linked_account_uses_one_time_session(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(monkeypatch, email="driver@example.com")
    user = create_user(
        email="driver@example.com",
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kierowca",
        email_verified_at=timezone.now(),
    )
    SocialAccount.objects.create(
        user=user,
        provider=SocialAuthProvider.GOOGLE,
        provider_user_id="google-123",
        email="driver@example.com",
    )
    client = APIClient()
    state = start_google_flow(client)

    callback_response = finish_google_callback(client, state)

    assert callback_response.status_code == 302
    assert callback_response["Location"].startswith(
        "http://frontend.test/logowanie/social/callback?token="
    )
    raw_token = get_redirect_query(callback_response)["token"][0]

    session_response = client.post(
        "/api/v1/auth/oauth/session/",
        {"token": raw_token},
        format="json",
    )

    assert session_response.status_code == 200
    assert session_response.data["access"]
    assert session_response.data["refresh"]
    assert session_response.data["user"]["email"] == "driver@example.com"
    assert SocialAuthToken.objects.get(user=user).used_at is not None

    second_response = client.post(
        "/api/v1/auth/oauth/session/",
        {"token": raw_token},
        format="json",
    )
    assert second_response.status_code == 401
    assert second_response.data["detail"] == (
        "To logowanie zostało już wykorzystane. Zacznij jeszcze raz."
    )


def test_social_callback_rejects_existing_email_without_social_link(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(
        monkeypatch,
        email="driver@example.com",
        provider_user_id="google-new",
    )
    create_user(
        email="driver@example.com",
        password="StrongPass123!",
        email_verified_at=timezone.now(),
    )
    client = APIClient()
    state = start_google_flow(client)

    response = finish_google_callback(client, state)

    assert response.status_code == 302
    assert response["Location"] == "http://frontend.test/logowanie?socialAuthError=email_exists"
    assert not SocialAuthToken.objects.filter(provider_user_id="google-new").exists()


def test_social_callback_rejects_invalid_state(settings, monkeypatch):
    configure_social_auth(settings)
    mock_google_profile(monkeypatch)
    client = APIClient()
    start_google_flow(client)

    response = client.get(
        "/api/v1/auth/oauth/google/callback/",
        {"code": "provider-code", "state": "invalid"},
    )

    assert response.status_code == 302
    assert response["Location"] == "http://frontend.test/logowanie?socialAuthError=invalid_state"
    assert SocialAuthToken.objects.count() == 0


def test_a_provider_picture_address_longer_than_200_characters_completes_sign_up(
    settings, monkeypatch
):
    long_avatar = f"https://lh3.googleusercontent.com/a/{'x' * 380}=s96-c"
    configure_social_auth(settings)
    mock_google_profile(monkeypatch, avatar_url=long_avatar)
    client = APIClient()
    state = start_google_flow(client)
    raw_token = get_redirect_query(finish_google_callback(client, state))["token"][0]

    response = client.post(
        "/api/v1/auth/oauth/onboarding/complete/",
        {
            "token": raw_token,
            "birthDate": "2000-01-20",
            "phone": "+48 600 700 800",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 200
    assert get_user_model().objects.get(email="social-driver@example.com").avatar_url == long_avatar


def test_every_copy_of_a_picture_address_holds_what_the_sign_in_token_holds():
    def limit(model, field="avatar_url"):
        return model._meta.get_field(field).max_length

    assert limit(get_user_model()) >= limit(SocialAuthToken)
    assert limit(SchoolReview, "author_avatar_url") >= limit(get_user_model())
