"""RT-01, the recurring commands finally have a clock.

Fifteen management commands existed and nothing called them: a checkout sat
``PENDING`` forever despite its 30-minute TTL, and attachments outlived their
retention window. These tests pin the two properties that make the ticker worth
having, every task really is dispatched, and one broken task does not stop the
clock for the rest.
"""

import json
import logging
from contextlib import contextmanager
from io import StringIO
from unittest.mock import patch

import pytest
from django.core.management import call_command

from apps.common.brand import EVENTS_LOGGER
from apps.common.management.commands.run_scheduled_tasks import SCHEDULED_TASKS
from apps.common.observability import CorrelationIdFilter, JsonFormatter


def _run_once(side_effect=None):
    stdout, stderr = StringIO(), StringIO()
    with patch(
        "apps.common.management.commands.run_scheduled_tasks.call_command",
        side_effect=side_effect,
    ) as dispatched:
        call_command("run_scheduled_tasks", "--once", stdout=stdout, stderr=stderr)
    return dispatched, stdout.getvalue(), stderr.getvalue()


@contextmanager
def captured_event_lines():
    """`drively.events` does not propagate, so pytest's `caplog` never sees
    it; attach here instead, against the real formatter, the same pattern
    `test_observability.py` uses for `drively.request`."""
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


def test_every_scheduled_task_is_dispatched_on_the_first_tick():
    """A restart must not skip a day's retention pass, so nothing waits for a
    second tick to become due."""
    dispatched, stdout, _ = _run_once()

    assert [call.args[0] for call in dispatched.call_args_list] == [
        task.command for task in SCHEDULED_TASKS
    ]
    for task in SCHEDULED_TASKS:
        assert f"{task.command}: ok" in stdout


@pytest.mark.parametrize("failing", [task.command for task in SCHEDULED_TASKS])
def test_one_failing_task_does_not_stop_the_others(failing):
    """A broken retention pass must not keep checkout sessions alive.

    Without this the first exception would end the tick, and, in the loop,
    kill the process that is the only clock the system has.
    """

    def explode(command, *args, **kwargs):
        if command == failing:
            raise RuntimeError("boom")

    dispatched, stdout, stderr = _run_once(side_effect=explode)

    assert [call.args[0] for call in dispatched.call_args_list] == [
        task.command for task in SCHEDULED_TASKS
    ]
    assert f"{failing}: boom" in stderr
    assert f"{failing}: ok" not in stdout


def test_a_failing_task_logs_a_countable_event():
    """QA-OPS-003: the heartbeat is written unconditionally after every pass
    and only ever answers "is the loop still turning", so a task failing on
    every single tick looked identical, to the only automated signal this
    layer has, to one that always succeeds. The failure needs a signal of its
    own, not just a line on this process's own stderr nobody reads."""
    failing = SCHEDULED_TASKS[0].command

    def explode(command, *args, **kwargs):
        if command == failing:
            raise RuntimeError("boom")

    with captured_event_lines() as lines:
        _run_once(side_effect=explode)

    (line,) = [line for line in lines if line["message"].startswith("scheduled_task.failed")]
    assert line["message"] == f"scheduled_task.failed error_type=RuntimeError task={failing}"
    assert line["level"] == "ERROR"


def test_a_successful_task_logs_no_failure_event():
    with captured_event_lines() as lines:
        _run_once()

    assert not any("scheduled_task.failed" in line["message"] for line in lines)


def test_the_expiry_passes_run_more_often_than_the_retention_passes():
    """An expired checkout still holds its slot, so it cannot wait a day."""
    intervals = {task.command: task.every_seconds for task in SCHEDULED_TASKS}

    assert intervals["expire_payment_checkouts"] <= 5 * 60
    assert intervals["expire_lesson_proposals"] < intervals["purge_expired_document_attachments"]


def test_every_scheduled_command_exists():
    """A typo here is a task that silently never runs, which is exactly the
    failure this task was created to end."""
    from django.core.management import get_commands

    known = get_commands()
    for task in SCHEDULED_TASKS:
        assert task.command in known, task.command
