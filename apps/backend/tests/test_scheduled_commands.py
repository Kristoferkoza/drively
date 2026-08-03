"""L26-RUN-03: a command is either on a clock or deliberately off it.

Seven `notify_*` commands existed and not one of them was scheduled. Each
carried a promise the product makes in its own interface - a deadline reminder,
a job alert, a subscription ending - and none of those promises was ever kept,
because there was no list saying which commands are supposed to run and nothing
comparing that list to what exists.

This is the comparison. It fails on a command that is on neither list, which
means a new one cannot quietly become a promise nobody keeps.
"""

from pathlib import Path

import pytest
from django.core.management import get_commands

from apps.common.management.commands.run_scheduled_tasks import (
    MANUAL_COMMANDS,
    SCHEDULED_TASKS,
)

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def project_commands() -> set[str]:
    """Every management command this project defines, ignoring Django's own."""

    return {
        path.stem
        for path in BACKEND_ROOT.glob("apps/*/management/commands/*.py")
        if path.stem != "__init__"
    }


def scheduled_commands() -> set[str]:
    return {task.command for task in SCHEDULED_TASKS}


def test_every_command_is_either_scheduled_or_deliberately_manual():
    unaccounted = sorted(project_commands() - scheduled_commands() - MANUAL_COMMANDS)

    assert not unaccounted, (
        f"These commands are on no list: {unaccounted}. Add each to SCHEDULED_TASKS "
        "with an interval that makes its promise true, or to MANUAL_COMMANDS with a "
        "reason that survives being read aloud. A command on neither list is a "
        "feature nobody runs."
    )


def test_nothing_is_scheduled_that_does_not_exist():
    """A schedule naming a deleted command fails at runtime, once, in production."""
    missing = sorted(scheduled_commands() - project_commands())

    assert not missing, f"Scheduled but not defined anywhere: {missing}"


def test_no_command_is_both_scheduled_and_declared_manual():
    both = sorted(scheduled_commands() & MANUAL_COMMANDS)

    assert not both, f"Declared manual and scheduled at once: {both}"


def test_manual_commands_all_exist():
    """A stale exemption hides the next command that needs a decision."""
    missing = sorted(MANUAL_COMMANDS - project_commands())

    assert not missing, f"Declared manual but not defined anywhere: {missing}"


def test_every_notification_command_is_scheduled():
    """The specific gap this row was written about, pinned by name."""
    unscheduled = sorted(
        command
        for command in project_commands()
        if command.startswith("notify_") and command not in scheduled_commands()
    )

    assert not unscheduled, (
        f"Notification commands with no clock: {unscheduled}. Each is a promise the "
        "interface makes; schedule it or delete it together with the promise."
    )


@pytest.mark.parametrize("task", SCHEDULED_TASKS, ids=lambda task: task.command)
def test_every_scheduled_task_is_a_real_registered_command(task):
    assert task.command in get_commands(), f"{task.command} is scheduled but Django cannot find it."


@pytest.mark.parametrize("task", SCHEDULED_TASKS, ids=lambda task: task.command)
def test_every_interval_is_positive_and_not_absurdly_frequent(task):
    """A task due every few seconds is a busy loop wearing a schedule."""
    assert task.every_seconds >= 60
