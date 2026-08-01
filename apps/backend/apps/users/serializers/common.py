import ipaddress

from django.contrib.auth import get_user_model
from rest_framework.throttling import BaseThrottle

from apps.users.models import UserLoginEvent

User = get_user_model()


def get_client_ip(request) -> str | None:
    """Return the client address this deployment is allowed to believe.

    It used to read the first entry of ``X-Forwarded-For``, a header the client
    writes. The one screen whose whole job is to show a stranger's sign-in would
    then show the address that stranger chose, and an attacker naming the
    victim's address made the security log corroborate them (L26-SEC-12).

    ``BaseThrottle.get_ident`` is the project's single answer to "which address
    may we trust", and it follows ``NUM_PROXIES`` (L26-SEC-10). Reusing it keeps
    the login history and the rate limits from ever disagreeing about who is
    calling.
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

    Returns the entry so the caller can name it in the token it hands out: that
    is what lets the security screen mark the session actually asking, rather
    than guessing at the newest row (L26-SEC-12).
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
