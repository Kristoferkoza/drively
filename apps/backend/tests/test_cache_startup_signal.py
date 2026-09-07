"""QA-OPS-006: which cache mode a process is in was invisible.

`settings.py` already falls back from Redis to a per-process file cache when
`DJANGO_THROTTLE_REDIS_URL` is unset, silently: the fallback is correct for
tests and a bare local run and wrong for anything that needs the limit to
actually limit across processes. Nothing said which of the two a running
process was in. `CommonConfig.ready()` now logs it once at startup.
"""

import json
import logging
from contextlib import contextmanager
from io import StringIO

import pytest
from django.apps import apps
from django.test import override_settings

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import CorrelationIdFilter, JsonFormatter

pytestmark = pytest.mark.django_db


@contextmanager
def captured_event_lines():
    """`drively.events` does not propagate, so pytest's `caplog` never sees
    it; attach here instead, against the real formatter."""
    stream = StringIO()
    handler = logging.StreamHandler(stream)
    handler.setFormatter(JsonFormatter())
    handler.addFilter(CorrelationIdFilter())
    logger = logging.getLogger(EVENTS_LOGGER)
    logger.addHandler(handler)
    lines = []
    try:
        yield lines
    finally:
        logger.removeHandler(handler)
    lines.extend(json.loads(line) for line in stream.getvalue().splitlines() if line.strip())


@override_settings(DJANGO_THROTTLE_REDIS_URL="")
def test_a_process_without_redis_announces_the_file_backend():
    with captured_event_lines() as lines:
        apps.get_app_config("common").ready()

    (line,) = [line for line in lines if line["message"].startswith("cache.startup")]
    assert line["message"] == "cache.startup throttle_backend=file"


@override_settings(DJANGO_THROTTLE_REDIS_URL="redis://cache:6379/0")
def test_a_process_with_redis_announces_the_redis_backend():
    with captured_event_lines() as lines:
        apps.get_app_config("common").ready()

    (line,) = [line for line in lines if line["message"].startswith("cache.startup")]
    assert line["message"] == "cache.startup throttle_backend=redis"
