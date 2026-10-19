from __future__ import annotations

import functools
import hashlib
import hmac
import json
import secrets
from dataclasses import dataclass
from datetime import timedelta
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from django.utils import timezone
from google.auth import exceptions as google_exceptions
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token

from apps.users.models import (
    SocialAccount,
    SocialAuthProvider,
    SocialAuthToken,
    SocialAuthTokenKind,
    hash_social_auth_token,
)

GOOGLE_AUTHORIZATION_URL = "https://accounts.google.com/o/oauth2/v2/auth"
# Public OAuth endpoints; "TOKEN" names what they return, not a secret.
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
FACEBOOK_AUTHORIZATION_URL = "https://www.facebook.com/{version}/dialog/oauth"
FACEBOOK_TOKEN_URL = "https://graph.facebook.com/{version}/oauth/access_token"  # noqa: S105
FACEBOOK_PROFILE_URL = "https://graph.facebook.com/{version}/me"
SOCIAL_LOGIN_EXPIRED = (
    "Logowanie przez konto społecznościowe wygasło albo jest nieprawidłowe. Zacznij jeszcze raz."
)


class SocialOAuthError(Exception):
    """Base exception for a failed social authentication flow."""


class SocialOAuthConfigurationError(SocialOAuthError):
    """Raised when the selected provider is not configured."""


class SocialOAuthMissingEmailError(SocialOAuthError):
    """Raised when provider data cannot safely identify an e-mail address."""


@dataclass(frozen=True)
class SocialProfile:
    provider: str
    provider_user_id: str
    email: str
    first_name: str = ""
    last_name: str = ""
    avatar_url: str = ""


@dataclass(frozen=True)
class SocialProviderConfig:
    provider: str
    client_id: str
    client_secret: str
    redirect_uri: str


def get_supported_provider(provider: str) -> str:
    values = {choice.value for choice in SocialAuthProvider}
    if provider not in values:
        raise SocialOAuthConfigurationError("Nieobsługiwany dostawca logowania.")
    return provider


def get_facebook_graph_version() -> str:
    return f"v{settings.FACEBOOK_GRAPH_API_VERSION}"


def get_provider_config(provider: str, redirect_uri: str) -> SocialProviderConfig:
    provider = get_supported_provider(provider)

    if provider == SocialAuthProvider.GOOGLE:
        client_id = settings.GOOGLE_OAUTH_CLIENT_ID
        client_secret = settings.GOOGLE_OAUTH_CLIENT_SECRET
        configured_redirect_uri = settings.GOOGLE_OAUTH_REDIRECT_URI or redirect_uri
    elif provider == SocialAuthProvider.FACEBOOK:
        client_id = settings.FACEBOOK_OAUTH_CLIENT_ID
        client_secret = settings.FACEBOOK_OAUTH_CLIENT_SECRET
        configured_redirect_uri = settings.FACEBOOK_OAUTH_REDIRECT_URI or redirect_uri
    else:  # pragma: no cover - guarded by get_supported_provider
        raise SocialOAuthConfigurationError("Nieobsługiwany dostawca logowania.")

    if not client_id or not client_secret:
        raise SocialOAuthConfigurationError("Dostawca logowania nie jest skonfigurowany.")

    return SocialProviderConfig(
        provider=provider,
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=configured_redirect_uri,
    )


def build_authorization_url(config: SocialProviderConfig, state: str) -> str:
    if config.provider == SocialAuthProvider.GOOGLE:
        return build_google_authorization_url(config, state)
    if config.provider == SocialAuthProvider.FACEBOOK:
        return build_facebook_authorization_url(config, state)
    raise SocialOAuthConfigurationError("Nieobsługiwany dostawca logowania.")


def build_google_authorization_url(config: SocialProviderConfig, state: str) -> str:
    query = urlencode(
        {
            "client_id": config.client_id,
            "redirect_uri": config.redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "access_type": "online",
            "prompt": "select_account",
        }
    )
    return f"{GOOGLE_AUTHORIZATION_URL}?{query}"


def build_facebook_authorization_url(config: SocialProviderConfig, state: str) -> str:
    query = urlencode(
        {
            "client_id": config.client_id,
            "redirect_uri": config.redirect_uri,
            "response_type": "code",
            "scope": "email,public_profile",
            "state": state,
        }
    )
    return f"{FACEBOOK_AUTHORIZATION_URL.format(version=get_facebook_graph_version())}?{query}"


def request_json(
    url: str,
    *,
    method: str = "GET",
    data: dict[str, str] | None = None,
    headers: dict[str, str] | None = None,
) -> dict:
    body = urlencode(data).encode("utf-8") if data is not None else None
    request_headers = {"Accept": "application/json", **(headers or {})}
    if body is not None:
        request_headers["Content-Type"] = "application/x-www-form-urlencoded"

    # Callers pass the fixed provider endpoints above.
    request = Request(url, data=body, headers=request_headers, method=method)  # noqa: S310

    try:
        with urlopen(  # noqa: S310
            request, timeout=settings.OAUTH_HTTP_TIMEOUT_SECONDS
        ) as response:
            payload = response.read().decode("utf-8")
    except Exception as exc:
        raise SocialOAuthError("Nie udało się pobrać danych od dostawcy logowania.") from exc

    try:
        decoded = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise SocialOAuthError("Dostawca logowania zwrócił nieprawidłową odpowiedź.") from exc

    if not isinstance(decoded, dict):
        raise SocialOAuthError("Dostawca logowania zwrócił nieprawidłową odpowiedź.")

    return decoded


def exchange_code_for_social_profile(
    *,
    provider: str,
    code: str,
    redirect_uri: str,
) -> SocialProfile:
    config = get_provider_config(provider, redirect_uri)
    if config.provider == SocialAuthProvider.GOOGLE:
        return exchange_google_code(config, code)
    if config.provider == SocialAuthProvider.FACEBOOK:
        return exchange_facebook_code(config, code)
    raise SocialOAuthConfigurationError("Nieobsługiwany dostawca logowania.")


def verify_google_id_token(token: str, client_id: str) -> dict:
    # The library fetches Google's signing certificates with a 120-second default
    # and no way to pass a timeout through `verify_oauth2_token`, hence the partial.
    request = functools.partial(
        google_requests.Request(), timeout=settings.OAUTH_HTTP_TIMEOUT_SECONDS
    )
    try:
        claims = google_id_token.verify_oauth2_token(token, request, client_id)
    except google_exceptions.TransportError as exc:
        raise SocialOAuthError(
            "Nie udało się połączyć z Google. Spróbuj zalogować się ponownie."
        ) from exc
    except ValueError as exc:
        raise SocialOAuthError("Token identyfikacyjny Google jest nieprawidłowy.") from exc

    if not isinstance(claims, dict):
        raise SocialOAuthError("Token identyfikacyjny Google jest nieprawidłowy.")
    return claims


def exchange_google_code(config: SocialProviderConfig, code: str) -> SocialProfile:
    token_data = request_json(
        GOOGLE_TOKEN_URL,
        method="POST",
        data={
            "code": code,
            "client_id": config.client_id,
            "client_secret": config.client_secret,
            "redirect_uri": config.redirect_uri,
            "grant_type": "authorization_code",
        },
    )
    access_token = token_data.get("access_token")
    id_token = token_data.get("id_token")
    if not isinstance(access_token, str) or not access_token:
        raise SocialOAuthError("Google nie zwrócił tokenu dostępu.")
    if not isinstance(id_token, str) or not id_token:
        raise SocialOAuthError("Google nie zwrócił tokenu identyfikacyjnego.")

    claims = verify_google_id_token(id_token, config.client_id)

    userinfo = request_json(
        GOOGLE_USERINFO_URL,
        headers={"Authorization": f"Bearer {access_token}"},
    )
    provider_user_id = str(userinfo.get("sub") or claims.get("sub") or "").strip()
    if not provider_user_id or provider_user_id != str(claims.get("sub") or ""):
        raise SocialOAuthError("Google zwrócił niespójny identyfikator użytkownika.")

    userinfo_email = str(userinfo.get("email") or "").strip().lower()
    claims_email = str(claims.get("email") or "").strip().lower()
    if userinfo_email and claims_email and userinfo_email != claims_email:
        raise SocialOAuthError("Google zwrócił niespójny adres e-mail użytkownika.")

    email = userinfo_email or claims_email
    email_verified = userinfo.get("email_verified", claims.get("email_verified"))
    if not email or email_verified is not True:
        raise SocialOAuthMissingEmailError("Google nie zwrócił potwierdzonego adresu e-mail.")

    return SocialProfile(
        provider=SocialAuthProvider.GOOGLE,
        provider_user_id=provider_user_id,
        email=email,
        first_name=str(userinfo.get("given_name") or "").strip(),
        last_name=str(userinfo.get("family_name") or "").strip(),
        avatar_url=str(userinfo.get("picture") or "").strip(),
    )


def build_facebook_appsecret_proof(access_token: str, client_secret: str) -> str:
    return hmac.new(
        client_secret.encode("utf-8"),
        msg=access_token.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()


def exchange_facebook_code(config: SocialProviderConfig, code: str) -> SocialProfile:
    token_query = urlencode(
        {
            "client_id": config.client_id,
            "client_secret": config.client_secret,
            "redirect_uri": config.redirect_uri,
            "code": code,
        }
    )
    version = get_facebook_graph_version()
    token_data = request_json(f"{FACEBOOK_TOKEN_URL.format(version=version)}?{token_query}")
    access_token = token_data.get("access_token")
    if not isinstance(access_token, str) or not access_token:
        raise SocialOAuthError("Facebook nie zwrócił tokenu dostępu.")

    profile_query = urlencode(
        {
            "fields": "id,email,first_name,last_name,picture.type(large)",
            "access_token": access_token,
            "appsecret_proof": build_facebook_appsecret_proof(access_token, config.client_secret),
        }
    )
    profile = request_json(f"{FACEBOOK_PROFILE_URL.format(version=version)}?{profile_query}")
    provider_user_id = str(profile.get("id") or "").strip()
    email = str(profile.get("email") or "").strip().lower()
    if not provider_user_id:
        raise SocialOAuthError("Facebook nie zwrócił identyfikatora użytkownika.")
    if not email:
        raise SocialOAuthMissingEmailError("Facebook nie zwrócił adresu e-mail.")

    picture = profile.get("picture")
    picture_data = picture.get("data") if isinstance(picture, dict) else None
    avatar_url = picture_data.get("url") if isinstance(picture_data, dict) else ""

    return SocialProfile(
        provider=SocialAuthProvider.FACEBOOK,
        provider_user_id=provider_user_id,
        email=email,
        first_name=str(profile.get("first_name") or "").strip(),
        last_name=str(profile.get("last_name") or "").strip(),
        avatar_url=str(avatar_url or "").strip(),
    )


def create_social_auth_token(
    *,
    kind: str,
    profile: SocialProfile,
    user=None,
) -> tuple[str, SocialAuthToken]:
    if kind == SocialAuthTokenKind.LOGIN and user is None:
        raise ImproperlyConfigured("Login social auth tokens require a user.")

    raw_token = secrets.token_urlsafe(32)
    expires_at = timezone.now() + timedelta(minutes=settings.SOCIAL_AUTH_TOKEN_LIFETIME_MINUTES)
    token = SocialAuthToken.objects.create(
        token_hash=hash_social_auth_token(raw_token),
        kind=kind,
        provider=profile.provider,
        user=user,
        provider_user_id=profile.provider_user_id,
        email=profile.email,
        first_name=profile.first_name[:150],
        last_name=profile.last_name[:150],
        avatar_url=profile.avatar_url[:500],
        expires_at=expires_at,
    )
    return raw_token, token


def get_valid_social_auth_token(
    *,
    raw_token: str,
    kind: str | None = None,
    lock: bool = False,
) -> SocialAuthToken:
    queryset = SocialAuthToken.objects.select_related("user")
    if lock:
        queryset = queryset.select_for_update(of=("self",))

    try:
        token = queryset.get(token_hash=hash_social_auth_token(raw_token))
    except SocialAuthToken.DoesNotExist as exc:
        raise SocialOAuthError(SOCIAL_LOGIN_EXPIRED) from exc

    if kind and token.kind != kind:
        raise SocialOAuthError(SOCIAL_LOGIN_EXPIRED)
    if token.used_at:
        raise SocialOAuthError("To logowanie zostało już wykorzystane. Zacznij jeszcze raz.")
    if token.is_expired():
        raise SocialOAuthError(SOCIAL_LOGIN_EXPIRED)
    return token


@transaction.atomic
def consume_social_auth_token(*, raw_token: str, kind: str) -> SocialAuthToken:
    token = get_valid_social_auth_token(raw_token=raw_token, kind=kind, lock=True)
    token.mark_used()
    return token


def update_social_account_login(account: SocialAccount) -> None:
    account.last_login_at = timezone.now()
    account.save(update_fields=("last_login_at",))
