import math
import time
from datetime import UTC, datetime

from django.core.cache import cache
from rest_framework.exceptions import APIException
from rest_framework.settings import api_settings
from rest_framework.throttling import SimpleRateThrottle


DURATION_UNITS = {
    "s": 1,
    "m": 60,
    "h": 60 * 60,
    "d": 60 * 60 * 24,
}


def parse_throttle_rate(rate):
    """Parse DRF throttle rates with optional numeric duration prefixes."""

    if rate is None:
        return None, None

    num, period = rate.split("/")
    num_requests = int(num)
    duration_count_text = ""
    duration_unit_text = ""

    for character in period.strip().lower():
        if character.isdigit():
            if duration_unit_text:
                break
            duration_count_text += character
            continue
        duration_unit_text += character

    duration_count = int(duration_count_text or "1")
    duration_unit = duration_unit_text[0]
    duration = duration_count * DURATION_UNITS[duration_unit]
    return num_requests, duration


def build_available_media_limit():
    return {
        "available": True,
        "retryAfterSeconds": None,
        "availableAt": None,
    }


def build_locked_media_limit(wait):
    retry_after_seconds = max(1, math.ceil(wait)) if wait is not None else None
    available_at = None
    if retry_after_seconds is not None:
        available_at = datetime.fromtimestamp(
            time.time() + retry_after_seconds,
            tz=UTC,
        ).isoformat()
    return {
        "available": False,
        "retryAfterSeconds": retry_after_seconds,
        "availableAt": available_at,
    }


def get_throttle_status(scope, ident):
    """Return whether a scoped throttle is currently available for an identity."""

    rate = api_settings.DEFAULT_THROTTLE_RATES.get(scope)
    num_requests, duration = parse_throttle_rate(rate)
    if not num_requests or not duration:
        return build_available_media_limit()

    now = time.time()
    cache_key = SimpleRateThrottle.cache_format % {"scope": scope, "ident": ident}
    history = [
        timestamp
        for timestamp in cache.get(cache_key, [])
        if timestamp > now - duration
    ]

    if len(history) < num_requests:
        return build_available_media_limit()

    available_at_timestamp = min(history) + duration
    retry_after_seconds = max(1, math.ceil(available_at_timestamp - now))
    available_at = datetime.fromtimestamp(
        available_at_timestamp,
        tz=UTC,
    ).isoformat()
    return {
        "available": False,
        "retryAfterSeconds": retry_after_seconds,
        "availableAt": available_at,
    }


class MediaUploadThrottled(APIException):
    """429 response with a user-friendly detail and machine-readable retry time."""

    status_code = 429
    default_code = "throttled"

    def __init__(self, detail, wait=None):
        self.wait = max(1, math.ceil(wait)) if wait is not None else None
        self.detail = {
            "detail": detail,
            "mediaLimit": build_locked_media_limit(self.wait),
        }


class ViewScopedRateThrottle(SimpleRateThrottle):
    """Rate throttle that resolves its scope from the view at request time."""

    def __init__(self):
        # SimpleRateThrottle resolves `.scope` in `__init__`, but these throttles
        # switch scope per HTTP method in the view's `get_throttles()` hook.
        # Delay resolving the configured rate until `allow_request()` receives
        # the concrete view instance.
        pass

    def allow_request(self, request, view):
        self.scope = getattr(view, "throttle_scope", None)
        if not self.scope:
            return True

        self.rate = self.get_rate()
        if self.rate is None:
            return True

        self.num_requests, self.duration = self.parse_rate(self.rate)
        return super().allow_request(request, view)

    def parse_rate(self, rate):
        return parse_throttle_rate(rate)


class UserScopedRateThrottle(ViewScopedRateThrottle):
    """Rate-limit an authenticated user's action by DRF throttle scope."""

    def get_cache_key(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return None
        return self.cache_format % {
            "scope": self.scope,
            "ident": request.user.pk,
        }
