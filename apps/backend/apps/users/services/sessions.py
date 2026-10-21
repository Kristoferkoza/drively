"""Issuing a session and taking it back.

A rewritten password hash alone changes nothing for whoever holds the old refresh token, which keeps minting access tokens until it expires, so blacklisting the outstanding ones is what makes the change mean something; already-issued access tokens stay valid, so the window is one access lifetime.
"""

import ipaddress

from django.utils import timezone
from rest_framework.throttling import BaseThrottle
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from apps.users.models import UserLoginEvent


def get_client_ip(request) -> str | None:
    """Return the client address this deployment is allowed to believe.

    ``BaseThrottle.get_ident`` is the project's single answer to which address may be trusted, and reading ``X-Forwarded-For`` directly let a stranger choose the address the security screen shows for their own sign-in.
    """

    candidate = (BaseThrottle().get_ident(request) or "").strip()
    if not candidate:
        return None

    try:
        ipaddress.ip_address(candidate)
    except ValueError:
        return None

    return candidate


def get_device_label(user_agent: str) -> str:
    """Build a compact user-facing device label from a browser user agent."""

    if not user_agent:
        return "Nieznane urządzenie"

    browser = "Przeglądarka"
    if "Edg/" in user_agent or "Edge/" in user_agent:
        browser = "Edge"
    elif "Chrome/" in user_agent and "Chromium" not in user_agent:
        browser = "Chrome"
    elif "Firefox/" in user_agent:
        browser = "Firefox"
    elif "Safari/" in user_agent:
        browser = "Safari"

    platform = "urządzeniu"
    if "Windows" in user_agent:
        platform = "Windows"
    elif "iPhone" in user_agent:
        platform = "iPhone"
    elif "iPad" in user_agent:
        platform = "iPad"
    elif "Android" in user_agent:
        platform = "Android"
    elif "Mac OS X" in user_agent or "Macintosh" in user_agent:
        platform = "macOS"
    elif "Linux" in user_agent:
        platform = "Linux"

    return f"{browser} na {platform}"


def get_location_label(ip_address: str | None) -> str:
    """Return a safe, simplified location label without external geolocation."""

    if not ip_address:
        return "Lokalizacja niedostępna"

    parsed = ipaddress.ip_address(ip_address)
    if parsed.is_private or parsed.is_loopback or parsed.is_link_local:
        return "Lokalizacja niedostępna"

    return f"Adres IP {ip_address}"


def record_login_event(user, request) -> UserLoginEvent:
    """Persist a lightweight login history entry for a successful sign-in.

    Returns the entry so the caller can name it in the token, which is what lets the security screen mark the session actually asking.
    """

    ip_address = get_client_ip(request)
    user_agent = request.META.get("HTTP_USER_AGENT", "")[:1000]
    return UserLoginEvent.objects.create(
        user=user,
        ip_address=ip_address,
        user_agent=user_agent,
        device=get_device_label(user_agent),
        location=get_location_label(ip_address),
    )


def issue_token_pair(user, request) -> dict:
    """A refresh and access token for a sign-in of ``user``, recorded in its login history."""
    refresh = RefreshToken.for_user(user)
    # The refresh carries the claim, so every access token minted from it names the same login.
    refresh["login_event"] = str(record_login_event(user, request).uuid)
    return {"refresh": str(refresh), "access": str(refresh.access_token)}


def set_user_password(user, raw_password) -> None:
    """Give ``user`` a new password and end every session opened with the old one."""
    user.set_password(raw_password)
    user.last_password_change_at = timezone.now()
    user.save(update_fields=["password", "last_password_change_at"])
    revoke_user_refresh_tokens(user)


def revoke_user_refresh_tokens(user) -> int:
    """Blacklist every outstanding refresh token of ``user``.

    Already-blacklisted tokens are left alone, so calling this twice is not an error.
    """
    revoked = 0
    tokens = OutstandingToken.objects.filter(user=user).only("id")
    for token in tokens.iterator():
        _, created = BlacklistedToken.objects.get_or_create(token=token)
        if created:
            revoked += 1
    return revoked
