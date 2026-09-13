"""Rate limiting that survives a burst.

DRF reads a list of timestamps and writes it back, so concurrent requests overwrite each other and the counter loses most of a burst; this counts a fixed window atomically instead, which means up to `2 * rate` can pass across a boundary and that the atomicity comes from Redis rather than from a bare local file cache.
"""

import math
import time
from datetime import UTC, datetime

from django.core.cache import caches
from django.core.cache.backends.base import InvalidCacheBackendError
from rest_framework.exceptions import APIException
from rest_framework.settings import api_settings
from rest_framework.throttling import (
    AnonRateThrottle,
    ScopedRateThrottle,
    SimpleRateThrottle,
    UserRateThrottle,
)

DURATION_UNITS = {
    "s": 1,
    "m": 60,
    "h": 60 * 60,
    "d": 60 * 60 * 24,
}

THROTTLE_CACHE_ALIAS = "throttle"


def get_throttle_cache():
    """The cache the counters live in.

    The fallback is only reached by a test that replaces `CACHES` wholesale, and the `except` is narrow so a misconfigured Redis cannot quietly count into a file.
    """
    try:
        return caches[THROTTLE_CACHE_ALIAS]
    except InvalidCacheBackendError:
        return caches["default"]


def window_start(now: float, duration: int) -> float:
    """The opening instant of the fixed window `now` falls into."""
    return now - (now % duration)


def window_cache_key(key: str, now: float, duration: int) -> str:
    return f"{key}:{int(window_start(now, duration))}"


def increment_window(cache, key: str, ttl: int) -> int:
    """Count one request in `key`, atomically where the store allows it.

    `incr` first, a single round trip on every request but the first, and `add` is `SET NX` so exactly one caller creates the window.
    """
    try:
        return cache.incr(key)
    except ValueError:
        pass

    if cache.add(key, 1, ttl):
        return 1

    try:
        return cache.incr(key)
    except ValueError:
        # The window expired between the two calls. Counting this request as
        # the first of the next window is the only answer left, and it is the
        # forgiving one, which is the right way to be wrong here.
        cache.set(key, 1, ttl)
        return 1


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
    """Return whether a scoped throttle is currently available for an identity.

    Reads the counter without touching it, because the profile screen asks on every render and an answer that spent a request would be a limit enforcing itself.
    """

    rate = api_settings.DEFAULT_THROTTLE_RATES.get(scope)
    num_requests, duration = parse_throttle_rate(rate)
    if not num_requests or not duration:
        return build_available_media_limit()

    now = time.time()
    base_key = SimpleRateThrottle.cache_format % {"scope": scope, "ident": ident}
    used = get_throttle_cache().get(window_cache_key(base_key, now, duration), 0)

    if used < num_requests:
        return build_available_media_limit()

    available_at_timestamp = window_start(now, duration) + duration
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


class AtomicRateThrottleMixin:
    """Counts with `incr` instead of rewriting a list of timestamps.

    Mixed into `SimpleRateThrottle` subclasses so only the counting changes and DRF keeps its rate parsing and `get_cache_key`.
    """

    def allow_request(self, request, view):
        if self.rate is None:
            return True

        self.key = self.get_cache_key(request, view)
        if self.key is None:
            return True

        now = time.time()
        self.window_ends_at = window_start(now, self.duration) + self.duration
        self.now = now

        cache = get_throttle_cache()
        # One extra second of life, so a counter cannot expire a hair before the
        # window it is counting closes and forgive the tail of a burst.
        used = increment_window(
            cache,
            window_cache_key(self.key, now, self.duration),
            ttl=int(self.window_ends_at - now) + 1,
        )

        return used <= self.num_requests

    def wait(self):
        """Seconds until the window resets, which is when the budget returns."""
        return max(1, math.ceil(self.window_ends_at - time.time()))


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


class AtomicAnonRateThrottle(AtomicRateThrottleMixin, AnonRateThrottle):
    """The `anon` scope, counted atomically."""


class AtomicUserRateThrottle(AtomicRateThrottleMixin, UserRateThrottle):
    """The `user` scope, counted atomically."""


class AtomicScopedRateThrottle(AtomicRateThrottleMixin, ScopedRateThrottle):
    """A view's `throttle_scope`, counted atomically.

    Replaces DRF's own everywhere: the tight per-action scopes are what a burst aims at, and the tighter the limit the larger the share one burst could take.
    """

    def allow_request(self, request, view):
        # The scope lives on the view, so the rate waits for the request, and
        # it resolves here rather than through DRF, which would go on to call
        # `SimpleRateThrottle.allow_request` and put the timestamp list back.
        self.scope = getattr(view, self.scope_attr, None)
        if not self.scope:
            return True

        self.rate = self.get_rate()
        if self.rate is None:
            return True

        self.num_requests, self.duration = self.parse_rate(self.rate)

        return super().allow_request(request, view)

    def parse_rate(self, rate):
        return parse_throttle_rate(rate)


class ViewScopedRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate throttle that resolves its scope from the view at request time."""

    def __init__(self):
        # These throttles switch scope per HTTP method in `get_throttles()`, so
        # the rate waits for the concrete view instance.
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


class SupportReportEmailRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit support report submission by the reporter's contact e-mail.

    Every anonymous visitor shares the web server's address under SSR, so an IP-keyed limit alone would not stop one contact address flooding the inbox.
    """

    scope = "support_report_email"

    def get_cache_key(self, request, view):
        data = request.data if isinstance(request.data, dict) else {}
        # Capped rather than trusted with length: this becomes a Redis key,
        # and nothing has validated the request body yet at throttle time.
        email = (data.get("contactEmail") or "").strip().lower()[:254]
        if not email:
            return None
        return self.cache_format % {"scope": self.scope, "ident": email}
