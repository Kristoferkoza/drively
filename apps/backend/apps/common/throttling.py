"""Rate limiting that survives a burst.

DRF reads a list of timestamps and writes it back, so concurrent requests overwrite each other and the counter loses most of a burst; this counts a fixed window atomically instead, which means up to `2 * rate` can pass across a boundary and that the atomicity comes from Redis rather than from a bare local file cache.
"""

import math
import time

from django.core.cache import caches
from django.core.cache.backends.base import InvalidCacheBackendError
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


def get_scope_wait(scope, ident):
    """Seconds until `ident` may spend `scope` again, or `None` while it still may.

    Reads the counter without touching it, because the profile screen asks on every render and an answer that spent a request would be a limit enforcing itself.
    """

    rate = api_settings.DEFAULT_THROTTLE_RATES.get(scope)
    num_requests, duration = parse_throttle_rate(rate)
    if not num_requests or not duration:
        return None

    now = time.time()
    base_key = SimpleRateThrottle.cache_format % {"scope": scope, "ident": ident}
    used = get_throttle_cache().get(window_cache_key(base_key, now, duration), 0)

    if used < num_requests:
        return None
    return window_start(now, duration) + duration - now


def body_string(request, field):
    """The string under ``field`` in the request body, or ``None`` for any other type or shape.

    Throttles run before the serializer, so a list body or a number in the field is not an error yet.
    """

    data = request.data
    value = data.get(field) if isinstance(data, dict) else None
    return value if isinstance(value, str) else None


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


class AtomicAnonRateThrottle(AtomicRateThrottleMixin, AnonRateThrottle):
    """The `anon` scope, counted atomically."""


class AtomicUserRateThrottle(AtomicRateThrottleMixin, UserRateThrottle):
    """The `user` scope, counted atomically."""


class AtomicScopedRateThrottle(AtomicRateThrottleMixin, ScopedRateThrottle):
    """A view's `throttle_scope`, counted atomically.

    Replaces DRF's own everywhere: the tight per-action scopes are what a burst aims at, and the tighter the limit the larger the share one burst could take.
    """

    def allow_request(self, request, view):
        # The rate is resolved from the view here rather than through DRF's
        # `allow_request`, which would put the timestamp list back.
        self.scope = getattr(view, self.scope_attr, None)
        self.rate = self.get_rate() if self.scope else None
        if self.rate is not None:
            self.num_requests, self.duration = parse_throttle_rate(self.rate)
        return super().allow_request(request, view)


class UserScopedRateThrottle(AtomicScopedRateThrottle):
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
        # Capped rather than trusted with length: this becomes a Redis key.
        email = (body_string(request, "contactEmail") or "").strip().lower()[:254]
        if not email:
            return None
        return self.cache_format % {"scope": self.scope, "ident": email}
