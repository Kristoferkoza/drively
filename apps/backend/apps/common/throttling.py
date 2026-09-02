"""Rate limiting that survives a burst.

DRF's `SimpleRateThrottle` keeps a list of timestamps and rewrites the whole
list on every request: `cache.get`, then `cache.set`. Concurrent requests read
the same list and overwrite each other, so the counter loses most of a burst,
which is the one moment a limit is for. Measured on 2026-08-07: 360 parallel
requests against a 300/min limit produced zero rejections and left 26
timestamps behind, a 93 percent undercount.

The counter here is a fixed window incremented in one atomic step. Django's
Redis backend stores integers unpickled precisely so `incr` can be a native
`INCRBY`, and `add` is a `SET NX EX`, so first-writer-wins creates the window
and everyone else increments it. Nothing reads a value in order to write it
back.

Two consequences worth stating rather than discovering later:

- A fixed window is not a sliding one. Up to `2 * rate` requests can pass
  across a window boundary, which is the standard trade for an atomic counter.
  The limits here are burst ceilings well above human pace, so a factor of two
  at the seam costs nothing that the sliding log was buying.
- Atomicity comes from the store, not from this file. Under the file cache used
  in tests and in a bare local run, `incr` is not atomic across processes; under
  Redis, which `docker-compose.yml` provides through `DJANGO_THROTTLE_REDIS_URL`,
  it is. The counting logic is identical either way, so tests exercise the real
  path.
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

    `settings.py` always defines the alias, so the fallback is only reached by a
    test that replaces `CACHES` wholesale. Narrow on purpose: a broad `except`
    here would swallow a misconfigured Redis and quietly count into a file, and
    the whole point of this module is not to be quietly wrong.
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

    `incr` first, because on every request but the first of a window that is a
    single round trip. `add` only runs when the window has just opened, and it
    is `SET NX`, so exactly one caller creates the counter and the losers
    increment what the winner created.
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

    Reads the counter without touching it: this answers "may I upload", which
    the profile screen asks on every render, and an answer that spent a request
    would be a limit that enforces itself.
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

    Mixed into `SimpleRateThrottle` subclasses so they keep DRF's rate parsing,
    scope resolution and `get_cache_key`, and only the counting changes.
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

    Replaces `rest_framework.throttling.ScopedRateThrottle` everywhere. The
    tight per-action scopes are the ones a burst is aimed at: login, password
    reset, sign-up, uploads. They were the least protected of all, because the
    tighter the limit, the larger the share of it a single burst could take
    before the counter caught up with itself.
    """

    def allow_request(self, request, view):
        # `ScopedRateThrottle.__init__` is a no-op: the scope lives on the view,
        # so the rate cannot be resolved until the request arrives. Resolving it
        # here rather than inheriting DRF's version, because DRF's would then
        # call `SimpleRateThrottle.allow_request` and put the timestamp list
        # back.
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


class SupportReportEmailRateThrottle(AtomicRateThrottleMixin, SimpleRateThrottle):
    """Rate-limit support report submission by the reporter's contact e-mail.

    The scoped ``support_report`` throttle bounds volume per source address,
    but SSR means every anonymous visitor shares the web server's address
    (see the ``anon``/``public_discovery`` comments in settings.py), so an
    IP-keyed limit alone would not stop one contact address from being used
    to flood the inbox. Mirrors ``apps.users.throttling.EmailScopedRateThrottle``
    for the differently-named ``contactEmail`` field this endpoint accepts.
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
