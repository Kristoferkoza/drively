import ipaddress

from django.contrib.auth import get_user_model

from apps.users.models import UserLoginEvent

User = get_user_model()


def get_client_ip(request) -> str | None:
    """Return a validated client IP address from proxy-aware request headers."""

    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "")
    candidate = (
        forwarded_for.split(",", 1)[0].strip()
        or request.META.get(
            "REMOTE_ADDR",
            "",
        ).strip()
    )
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


def record_login_event(user, request) -> None:
    """Persist a lightweight login history entry for a successful sign-in."""

    ip_address = get_client_ip(request)
    user_agent = request.META.get("HTTP_USER_AGENT", "")[:1000]
    UserLoginEvent.objects.create(
        user=user,
        ip_address=ip_address,
        user_agent=user_agent,
        device=get_device_label(user_agent),
        location=get_location_label(ip_address),
    )
