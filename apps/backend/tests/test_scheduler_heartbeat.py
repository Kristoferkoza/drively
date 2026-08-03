"""L26-RUN-02: the ticker leaves proof, and stale proof reads as stale.

The container healthcheck is a shell one-liner over the same file, so what these
tests pin is the contract that one-liner depends on: the mark exists after a
pass, its age is what says whether the loop is still going round, and a loop
that never completed a pass has no mark at all rather than a fresh one.
"""

import os
import time

import pytest
from django.core.management import call_command

from apps.common.scheduler_heartbeat import (
    heartbeat_age_seconds,
    heartbeat_is_fresh,
    write_heartbeat,
)

pytestmark = pytest.mark.django_db

TWO_INTERVALS = 600


def test_a_pass_of_the_ticker_leaves_a_mark(tmp_path, settings):
    settings.SCHEDULER_HEARTBEAT_PATH = str(tmp_path / "beat")

    assert heartbeat_age_seconds() is None

    call_command("run_scheduled_tasks", once=True)

    assert heartbeat_is_fresh(max_age_seconds=TWO_INTERVALS)


def test_a_ticker_that_never_completed_a_pass_has_no_mark(tmp_path, settings):
    """Absent is not the same as fresh, and the healthcheck must not read it as fresh."""
    settings.SCHEDULER_HEARTBEAT_PATH = str(tmp_path / "never-written")

    assert heartbeat_age_seconds() is None
    assert heartbeat_is_fresh(max_age_seconds=TWO_INTERVALS) is False


def test_a_mark_older_than_two_intervals_is_stale(tmp_path, settings):
    settings.SCHEDULER_HEARTBEAT_PATH = str(tmp_path / "beat")
    path = write_heartbeat()

    stale = time.time() - (TWO_INTERVALS + 60)
    os.utime(path, (stale, stale))

    assert heartbeat_is_fresh(max_age_seconds=TWO_INTERVALS) is False
    assert heartbeat_age_seconds() > TWO_INTERVALS


def test_a_mark_inside_the_window_is_fresh(tmp_path, settings):
    settings.SCHEDULER_HEARTBEAT_PATH = str(tmp_path / "beat")
    path = write_heartbeat()

    recent = time.time() - (TWO_INTERVALS - 60)
    os.utime(path, (recent, recent))

    assert heartbeat_is_fresh(max_age_seconds=TWO_INTERVALS) is True


def test_the_mark_is_written_after_the_pass_not_before(tmp_path, settings, monkeypatch):
    """A mark written on entry stays fresh through a tick that hangs forever."""
    settings.SCHEDULER_HEARTBEAT_PATH = str(tmp_path / "beat")
    seen = {}

    from apps.common.management.commands import run_scheduled_tasks as module

    original_tick = module.Command._tick

    def recording_tick(self, last_run, stopping):
        seen["mark_existed_during_tick"] = os.path.exists(settings.SCHEDULER_HEARTBEAT_PATH)
        return original_tick(self, last_run, stopping)

    monkeypatch.setattr(module.Command, "_tick", recording_tick)
    call_command("run_scheduled_tasks", once=True)

    assert seen["mark_existed_during_tick"] is False
    assert heartbeat_is_fresh(max_age_seconds=TWO_INTERVALS)
