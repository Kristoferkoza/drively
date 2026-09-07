"""L26-OBS-01 slice 1/2: one identifier that follows a request everywhere.

The starting point was zero. `LOGGING` did not appear in the settings at all, so
Django's default configuration wrote unformatted lines to the console and nobody
could tell which of them belonged together. `getLogger` had two callers in the
whole backend. Nothing anywhere carried a request identifier.

What this module adds is deliberately small and dependency-free:

- a **correlation id** per request, taken from `X-Request-Id` when the caller
  already has one and generated when it does not, so a click in the browser and
  the backend work it causes share a name;
- a **logging filter** that puts that id on every record, so the id is a property
  of the log rather than something each call site has to remember;
- a **structured event helper** for the two boundaries the row names, checkout
  and provider webhooks, emitting counters as log lines rather than reaching for
  a metrics backend nobody has chosen yet (decision C3 is still open).

**No PII, and that is enforced rather than requested.** `log_event` takes a fixed
set of value types and refuses anything that could carry a name, an address or a
message body. A log line is read by more people, and kept longer, than the row it
describes.
"""

import json
import logging
import time
import uuid
from contextvars import ContextVar

from apps.common.brand import REQUEST_LOGGER

REQUEST_ID_HEADER = "X-Request-Id"
REQUEST_ID_META_KEY = "HTTP_X_REQUEST_ID"
MAX_REQUEST_ID_LENGTH = 64

_correlation_id: ContextVar[str] = ContextVar("correlation_id", default="")

# Values a structured event may carry. Everything here is an identifier, a count,
# a status or a flag; none of it can name a person.
ALLOWED_EVENT_VALUE_TYPES = (str, int, float, bool, type(None))

# Keys that have leaked personal data into logs in every product that ever wrote
# one. Refused outright rather than sanitised, because a sanitiser is a promise
# to keep noticing.
FORBIDDEN_EVENT_KEYS = frozenset(
    {
        "email",
        "e_mail",
        "mail",
        "phone",
        "phone_number",
        "name",
        "full_name",
        "first_name",
        "last_name",
        "address",
        "message",
        "body",
        "content",
        "note",
        "password",
        "token",
        "secret",
    }
)


class ForbiddenLogField(ValueError):
    """A structured event tried to carry something a log must not keep."""


def get_correlation_id() -> str:
    return _correlation_id.get()


def set_correlation_id(value: str) -> None:
    _correlation_id.set(value)


def normalize_correlation_id(raw: str | None) -> str:
    """A caller-supplied id, trimmed to something safe to write into a log.

    Callers are not trusted with length or alphabet: an id is echoed into every
    log line and into a response header, so a long or control-laden value would
    be a way to write whatever somebody likes into both.
    """

    candidate = (raw or "").strip()
    if not candidate:
        return uuid.uuid4().hex
    safe = "".join(char for char in candidate if char.isalnum() or char in "-_")
    return safe[:MAX_REQUEST_ID_LENGTH] or uuid.uuid4().hex


class CorrelationIdFilter(logging.Filter):
    """Puts the current correlation id on every record, so no call site has to."""

    def filter(self, record):
        record.correlation_id = get_correlation_id() or "-"
        return True


# The only per-request fields a log line may carry (L26-OBS-02). A whitelist
# rather than "whatever was passed": it is what makes the absence of personal
# data a property of the format instead of a promise each call site keeps.
REQUEST_LOG_FIELDS = ("method", "route", "status", "duration_ms")

UNRESOLVED_ROUTE = "<unresolved>"

request_logger = logging.getLogger(REQUEST_LOGGER)


def request_route(request) -> str:
    """The matched URL pattern, never the path the caller typed.

    This is the whole reason the request line cannot leak: a path carries
    whatever the caller put in it, while `/api/v1/schools/<slug:school_uuid>/`
    is written by us and names no one. A request that matched nothing has no
    pattern, and its path is exactly the untrusted string we refuse to keep.
    """

    match = getattr(request, "resolver_match", None)
    return getattr(match, "route", None) or UNRESOLVED_ROUTE


class JsonFormatter(logging.Formatter):
    """One line of JSON per record, with a fixed set of keys.

    Anything outside the whitelist is dropped rather than serialised, so a call
    site that attaches something careless to a record cannot widen the log.
    """

    def format(self, record):
        payload = {
            "ts": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "correlation_id": getattr(record, "correlation_id", "-"),
            "message": record.getMessage(),
        }
        for field in REQUEST_LOG_FIELDS:
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value
        if record.exc_info:
            payload["exc_type"] = record.exc_info[0].__name__
        return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


class CorrelationIdMiddleware:
    """Give every request an id, log one line about it, hand the id back.

    Placed early in `MIDDLEWARE` so the id exists before anything else can log,
    which also means this wraps the whole request and is the honest place to
    measure it. The response carries the id back because it is only useful to
    whoever is reading the other end: a user reporting a failure can quote it,
    and a frontend can put it in an error report without knowing anything else.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        correlation_id = normalize_correlation_id(request.META.get(REQUEST_ID_META_KEY))
        set_correlation_id(correlation_id)
        request.correlation_id = correlation_id
        started = time.perf_counter()
        response = None
        try:
            response = self.get_response(request)
        finally:
            # Logged inside the `finally` so a request that raised is still
            # counted: an endpoint that only fails would otherwise be the one
            # endpoint missing from the log. A raised request has no response,
            # and by the time Django turns it into one this middleware has
            # already returned, so 500 is the honest status to record.
            request_logger.info(
                "request",
                extra={
                    "method": request.method,
                    "route": request_route(request),
                    "status": response.status_code if response is not None else 500,
                    "duration_ms": round((time.perf_counter() - started) * 1000, 1),
                },
            )
            # Cleared on the way out: a worker thread is reused, and an id left
            # behind would label the next request with the previous one's name.
            set_correlation_id("")
        response[REQUEST_ID_HEADER] = correlation_id
        return response


def log_event(logger: logging.Logger, event: str, /, level: int = logging.INFO, **fields):
    """Emit one structured, countable line about a domain event.

    Deliberately not a metrics client. Choosing one is a hosting decision that
    has not been made (C3), and a log line with a stable `event` name is
    countable by every log pipeline that exists, including `grep`.
    """

    for key, value in fields.items():
        if key.lower() in FORBIDDEN_EVENT_KEYS:
            raise ForbiddenLogField(
                f"{key!r} must not be written to a log: it can name a person. "
                "Log an identifier instead."
            )
        if not isinstance(value, ALLOWED_EVENT_VALUE_TYPES):
            raise ForbiddenLogField(
                f"{key!r} is a {type(value).__name__}; structured events carry "
                "identifiers, counts, statuses and flags only."
            )

    payload = " ".join(f"{key}={value}" for key, value in sorted(fields.items()))
    if payload:
        logger.log(level, "%s %s", event, payload)
    else:
        logger.log(level, "%s", event)
