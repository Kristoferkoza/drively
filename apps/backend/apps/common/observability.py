"""One identifier that follows a request everywhere.

A correlation id per request, taken from `X-Request-Id` when the caller has one, a logging filter that puts it on every record so no call site has to remember, and a structured event helper that emits counters as log lines while no metrics backend is chosen; `log_event` takes a fixed set of value types, because a log line is read by more people and kept longer than the row it describes.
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

    An id is echoed into every log line and into a response header, so a long or control-laden value writes whatever somebody likes into both.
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


# The only per-request fields a log line may carry. A whitelist
# rather than "whatever was passed": it is what makes the absence of personal
# data a property of the format instead of a promise each call site keeps.
REQUEST_LOG_FIELDS = ("method", "route", "status", "duration_ms")

UNRESOLVED_ROUTE = "<unresolved>"

request_logger = logging.getLogger(REQUEST_LOGGER)


def request_route(request) -> str:
    """The matched URL pattern, never the path the caller typed.

    A path carries whatever the caller put in it while a pattern is written by us and names no one, and a request that matched nothing has no pattern.
    """

    match = getattr(request, "resolver_match", None)
    return getattr(match, "route", None) or UNRESOLVED_ROUTE


class RequestPathFilter(logging.Filter):
    """Puts the matched route where Django's request logger writes the typed path.

    `log_response` formats "Not Found: /the/path" for every 4xx and 5xx, and a path carries whatever the caller put in it, an e-mail or a PESEL included.
    """

    def filter(self, record):
        request = getattr(record, "request", None)
        if request is None or not isinstance(record.args, tuple):
            return True
        typed = {request.path, request.path.encode("unicode_escape").decode("ascii")}
        route = request_route(request)
        record.args = tuple(
            route if isinstance(arg, str) and arg in typed else arg for arg in record.args
        )
        return True


class JsonFormatter(logging.Formatter):
    """One line of JSON per record, with a fixed set of keys.

    Anything outside the whitelist is dropped, so a careless call site cannot widen the log.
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
            # With DEBUG off this is the only place a 500 says where in the code it failed.
            payload["exc_text"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


class CorrelationIdMiddleware:
    """Give every request an id, log one line about it, hand the id back.

    Early in `MIDDLEWARE` so the id exists before anything else can log, and the response carries it back for whoever is reading the other end.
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
            # Inside the `finally`, so an endpoint that only fails is not the
            # one missing from the log, and 500 is the honest status: Django
            # turns the exception into a response after this returns.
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

    Not a metrics client, choosing one being an open hosting decision, and a stable `event` name is countable by every pipeline including `grep`.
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
