"""L26-OBS-01 slice 1/2: the id follows the request, and the log keeps no people.

Two properties are worth a test each and both are easy to lose silently. An id
that is generated but never handed back is an id nobody can quote in a bug
report. And a structured-event helper that merely *asks* callers not to log
personal data is a rule that lasts until the first hurried afternoon.
"""

import io
import json
import logging
from contextlib import contextmanager

import pytest
from django.test import Client
from django.urls import path

from apps.common.brand import REQUEST_LOGGER
from apps.common.observability import (
    MAX_REQUEST_ID_LENGTH,
    REQUEST_ID_HEADER,
    REQUEST_LOG_FIELDS,
    UNRESOLVED_ROUTE,
    CorrelationIdFilter,
    ForbiddenLogField,
    JsonFormatter,
    get_correlation_id,
    log_event,
    normalize_correlation_id,
)

pytestmark = pytest.mark.django_db

URL = "/healthz"


def test_a_request_without_an_id_is_given_one_and_told_which():
    response = Client().get(URL)

    assigned = response.headers[REQUEST_ID_HEADER]
    assert assigned
    assert len(assigned) <= MAX_REQUEST_ID_LENGTH


def test_a_caller_supplied_id_is_kept_so_both_sides_use_one_name():
    response = Client().get(URL, headers={"x-request-id": "web-abc123"})

    assert response.headers[REQUEST_ID_HEADER] == "web-abc123"


def test_a_hostile_id_is_stripped_rather_than_echoed():
    """The id lands in every log line and in a response header.

    Left alone it would be a way to write arbitrary text into both, so the
    alphabet is closed and the length is capped.
    """

    response = Client().get(URL, headers={"x-request-id": "a b\nc\r<script>" + "x" * 200})

    echoed = response.headers[REQUEST_ID_HEADER]
    assert len(echoed) <= MAX_REQUEST_ID_LENGTH
    assert all(char.isalnum() or char in "-_" for char in echoed)


def test_an_empty_id_is_replaced_rather_than_passed_through():
    assert normalize_correlation_id("") != ""
    assert normalize_correlation_id(None) != ""
    assert normalize_correlation_id("   ") != ""


def test_the_id_does_not_leak_into_the_next_request():
    """Workers are reused; an id left behind would mislabel somebody else's work."""
    Client().get(URL, headers={"x-request-id": "first"})

    assert get_correlation_id() == ""


def test_every_record_carries_the_id_without_the_call_site_saying_so(caplog):
    record = logging.LogRecord("t", logging.INFO, __file__, 1, "msg", None, None)

    assert CorrelationIdFilter().filter(record) is True
    assert record.correlation_id == "-"


def test_a_structured_event_writes_a_countable_line(caplog):
    logger = logging.getLogger("drively.test.observability")

    with caplog.at_level(logging.INFO, logger="drively.test.observability"):
        log_event(logger, "checkout.created", provider="DEMO", amount=4900)

    assert "checkout.created" in caplog.text
    assert "provider=DEMO" in caplog.text
    assert "amount=4900" in caplog.text


@pytest.mark.parametrize(
    "field",
    ["email", "phone", "full_name", "address", "message", "password", "token"],
)
def test_a_field_that_can_name_a_person_is_refused(field):
    logger = logging.getLogger("drively.test.observability")

    with pytest.raises(ForbiddenLogField):
        log_event(logger, "checkout.created", **{field: "anything"})


def test_a_value_that_is_not_an_identifier_or_a_number_is_refused():
    """A dict or a model instance is a payload, and a payload is where PII hides."""
    logger = logging.getLogger("drively.test.observability")

    with pytest.raises(ForbiddenLogField):
        log_event(logger, "checkout.created", detail={"email": "a@b.pl"})


def test_an_event_with_no_fields_still_writes_its_name(caplog):
    logger = logging.getLogger("drively.test.observability")

    with caplog.at_level(logging.INFO, logger="drively.test.observability"):
        log_event(logger, "provider_event.signature_rejected")

    assert "provider_event.signature_rejected" in caplog.text


# --- L26-OBS-02: one JSON line per request -------------------------------


@contextmanager
def captured_request_lines(logger_name=REQUEST_LOGGER):
    """Capture what the configured pipeline would actually write.

    `drively.request` and `django.request` do not propagate, so pytest's `caplog` never sees them.
    Attaching here also means the assertions run against the real formatter and
    the real filter rather than a hand-rolled copy of them, which is the only
    way this test fails if the settings stop wiring them together.
    """

    stream = io.StringIO()
    handler = logging.StreamHandler(stream)
    handler.setFormatter(JsonFormatter())
    handler.addFilter(CorrelationIdFilter())
    logger = logging.getLogger(logger_name)
    logger.addHandler(handler)
    lines = []
    try:
        yield lines
    finally:
        logger.removeHandler(handler)
    lines.extend(json.loads(line) for line in stream.getvalue().splitlines() if line.strip())


def test_every_request_leaves_one_json_line_naming_route_status_and_time():
    with captured_request_lines() as lines:
        response = Client().get(URL, headers={"x-request-id": "web-trace-1"})

    (line,) = lines
    assert line["message"] == "request"
    assert line["method"] == "GET"
    assert line["route"] == "healthz"
    assert line["status"] == response.status_code
    assert isinstance(line["duration_ms"], float)
    # The same name on both ends: what the caller can quote is what we can find.
    assert line["correlation_id"] == "web-trace-1"
    assert response.headers[REQUEST_ID_HEADER] == "web-trace-1"


def test_the_request_line_keeps_no_person_even_when_the_path_carries_one():
    """The route is the pattern, so an untrusted path cannot reach the log.

    A path is whatever the caller typed. This one carries all three of the
    things a Polish driving-school log must never keep, and none of them may
    appear in the line, in any field.
    """

    email, phone, pesel = "jan.kowalski@example.com", "601234567", "90010112345"

    with captured_request_lines() as lines:
        Client().get(f"/api/v1/schools/{email}/{phone}/{pesel}/")

    (line,) = lines
    rendered = json.dumps(line, ensure_ascii=False)
    assert email not in rendered
    assert phone not in rendered
    assert pesel not in rendered
    # An unmatched path has no pattern, and the path itself is exactly the
    # untrusted string being refused, so the route is named as absent.
    assert line["route"] == UNRESOLVED_ROUTE


def test_the_formatter_drops_anything_outside_the_whitelist():
    """A careless call site cannot widen the log by attaching a field."""

    with captured_request_lines() as lines:
        logging.getLogger(REQUEST_LOGGER).info(
            "request", extra={"method": "GET", "student_email": "leak@example.com"}
        )

    (line,) = lines
    assert "student_email" not in json.dumps(line)


# --- Django's own request logger: the traceback in, the typed path out ------

ALLOWED_LINE_KEYS = {
    "ts",
    "level",
    "logger",
    "correlation_id",
    "message",
    "exc_type",
    "exc_text",
    *REQUEST_LOG_FIELDS,
}


def _fail(_request, **_kwargs):
    raise RuntimeError("forced failure for the log test")


urlpatterns = [path("boom/<str:who>/", _fail)]


@pytest.mark.urls(__name__)
def test_an_unhandled_exception_logs_its_traceback_under_the_route():
    email = "jan.kowalski@example.com"

    with captured_request_lines("django.request") as lines:
        response = Client(raise_request_exception=False).get(f"/boom/{email}/")

    assert response.status_code == 500
    (line,) = lines
    assert line["level"] == "ERROR"
    assert line["message"] == "Internal Server Error: boom/<str:who>/"
    assert line["exc_type"] == "RuntimeError"
    assert "Traceback (most recent call last)" in line["exc_text"]
    assert "_fail" in line["exc_text"]
    assert email not in json.dumps(line, ensure_ascii=False)
    assert set(line) <= ALLOWED_LINE_KEYS


def test_a_not_found_path_carrying_personal_data_is_logged_as_unresolved():
    email, phone, pesel = "jan.kowalski@example.com", "601234567", "90010112345"

    with captured_request_lines("django.request") as lines:
        response = Client().get(f"/api/v1/schools/{email}/{phone}/{pesel}/")

    assert response.status_code == 404
    (line,) = lines
    rendered = json.dumps(line, ensure_ascii=False)
    assert line["message"] == f"Not Found: {UNRESOLVED_ROUTE}"
    assert email not in rendered
    assert phone not in rendered
    assert pesel not in rendered
    assert set(line) <= ALLOWED_LINE_KEYS
