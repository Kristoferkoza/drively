"""RT-01: the ticker that makes the expiry commands actually run.

Fifteen management commands existed and nothing called them, so a checkout
session sat ``PENDING`` forever despite its 30-minute TTL, attachments outlived
their retention window, and lesson proposals never expired. The commands were
correct; there was simply no clock.

This is a ticker, not a task queue. It runs the due commands in one process on a
fixed interval, in the order listed. That is enough for expiry and retention
work, which is idempotent, has no fan-out and does not care whether it runs at
12:00:00 or 12:04:00. It deliberately does not add a broker, a result backend or
a dependency, reaching for Celery to delete stale rows would cost a Redis in
every environment to solve a problem a loop solves.

The ceiling is real and worth naming before someone leans on it: one process, no
per-task retry, no distributed lock, and a slow task delays the ones behind it.
When work appears that needs any of those, a delivery worker with retries and
backoff (``L26-KOM-02``) is the obvious candidate, that is the moment to bring
in a real queue, not now.
"""

import logging
import signal
import time
from dataclasses import dataclass

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event
from apps.common.scheduler_heartbeat import write_heartbeat

DEFAULT_INTERVAL_SECONDS = 300

logger = logging.getLogger(EVENTS_LOGGER)


@dataclass(frozen=True)
class ScheduledTask:
    command: str
    # How often the task is due. Anything below the tick interval simply runs
    # every tick; the ticker never runs a task twice in one pass.
    every_seconds: int


# Ordered by urgency, so a slow task never delays a time-critical one behind it.
# An expired checkout still holds its slot, so it goes first.
SCHEDULED_TASKS: tuple[ScheduledTask, ...] = (
    ScheduledTask("expire_payment_checkouts", 5 * 60),
    # QA-OPS-005: a refund only ever starts PENDING now; this is the automatic
    # half of getting it to a terminal status (the other half is the permanent
    # manual admin override, for a provider with no reconciliation call yet).
    # Slower than the checkout clock above because nobody is watching a screen
    # for a refund the way a payer watches a checkout redirect, but far from a
    # daily cadence because real money is sitting unconfirmed.
    ScheduledTask("reconcile_pending_refunds", 15 * 60),
    ScheduledTask("expire_lesson_proposals", 15 * 60),
    ScheduledTask("expire_payment_subscriptions", 60 * 60),
    # Lesson reminders (L26-KOM-01/KOM-02). Both commands existed and nothing
    # called them, so the reminder e-mail the panel promises was never written
    # and never sent: the same gap RT-01 was built to close, reopened by a later
    # feature. Generating first, then draining, so a reminder created on this
    # tick goes out on this tick rather than waiting for the next one.
    ScheduledTask("generate_lesson_reminders", 15 * 60),
    ScheduledTask("deliver_notification_emails", 5 * 60),
    # Retention and destruction: legally bounded, not time-critical to the
    # minute, and heavier than the expiry passes.
    ScheduledTask("purge_expired_document_attachments", 24 * 60 * 60),
    ScheduledTask("destroy_expired_lesson_cards", 24 * 60 * 60),
    # The funnel log has no privacy clock - it cannot name anybody - but it grew
    # with every search and nothing deleted it (L26-AN-04).
    ScheduledTask("purge_expired_funnel_events", 24 * 60 * 60),
    # Learner inquiries do have one: a name and a phone number of somebody who
    # asked a school a question and usually never enrolled (L26-MKT-01).
    ScheduledTask("purge_expired_student_leads", 24 * 60 * 60),
    # Support reports carry a contact e-mail and free text (L26-OPER-05).
    ScheduledTask("purge_expired_support_reports", 24 * 60 * 60),
    # A declined or unresponsive school gave contact details for a
    # conversation that is now over (L26-SUPPLY-08).
    ScheduledTask("anonymize_expired_school_leads", 24 * 60 * 60),
    # Notifications the product promises in its own UI and never delivered,
    # because seven `notify_*` commands existed and not one of them was on this
    # list (L26-RUN-03). Every one of them is day-granular by its own
    # vocabulary - "za 7 dni", a seven-day expiry warning, a days-left counter -
    # so a daily pass is what makes the promise true and anything faster is
    # noise. All are idempotent by a `last_notified_at` watermark, a uniqueness
    # constraint or a period guard, so a repeated pass costs a query, not a
    # duplicate notification.
    ScheduledTask("notify_driver_zone_reminders", 24 * 60 * 60),
    ScheduledTask("notify_lesson_documentation_reminders", 24 * 60 * 60),
    ScheduledTask("notify_payment_subscriptions", 24 * 60 * 60),
    ScheduledTask("notify_driver_zone_legal_updates", 24 * 60 * 60),
    # Its own period guard keeps it weekly; running it daily only means it goes
    # out on the first day of a period instead of up to six days into one.
    # The panel stops waiting to be visited (L26-AN-09). Same shape as the
    # digest above: a weekly report on a daily pass, kept weekly by its own
    # period guard rather than by the interval.
    ScheduledTask("notify_school_weekly_reports", 24 * 60 * 60),
)


# Commands that are deliberately not on a clock, each for a reason that has to
# survive being read aloud. The test in tests/test_scheduled_commands.py refuses
# any command that is on neither list, so a new command cannot quietly become a
# promise nobody keeps - which is precisely how the seven above happened.
MANUAL_COMMANDS: frozenset[str] = frozenset(
    {
        # The ticker itself.
        "run_scheduled_tasks",
        # Demo data. Destructive, and run against a database somebody has just
        # confirmed they meant.
        "seed_demo_data",
        "seed_school_course_offers",
        # The official theory catalog and its media. Driven by a file that
        # arrives a few times a year, from a human who has it. Run last, after
        # the media sync and video conversion above it: it recomputes the
        # release's own content hashes and bundle sizes.
        "import_theory_questions",
        "sync_theory_question_media",
        "convert_theory_question_videos",
        "refresh_theory_catalog_release",
        # Phone-sized copies of question media. Same trigger as the conversion
        # above it, a catalog that arrives a few times a year, and rerunning it
        # on unchanged media only re-reads what is already built.
        "build_theory_mobile_media",
        # Onboarding a school that is moving in, driven by a file the school
        # sends once. It writes a roster and refuses to run twice on the same
        # rows, so a clock would have nothing to do but re-read a file that is
        # not there (L26-SUPPLY-02).
        "import_school_roster",
        # A census, not a chore. It lists the memberships written before QA-26
        # started refusing the "own rows" scope next to a whole-school key, and
        # every write since then is refused at the card, so the list can only
        # shrink as a school fixes each row by hand. On a clock it would find
        # the same rows every night and exit 1 at nobody.
        "find_scope_contradictions",
    }
)


class Command(BaseCommand):
    help = (
        "Runs the recurring expiry and retention commands on a fixed interval. "
        "Intended to run as its own long-lived process (the `scheduler` service)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=int,
            default=DEFAULT_INTERVAL_SECONDS,
            help=f"Seconds between ticks (default: {DEFAULT_INTERVAL_SECONDS}).",
        )
        parser.add_argument(
            "--once",
            action="store_true",
            help="Run every due task once and exit. Used by tests and by hand.",
        )

    def handle(self, *args, **options):
        interval = options["interval"]
        # Never runs a task on the first tick unless it is due: start every task
        # as due, so a restart does not skip a day's retention pass.
        last_run: dict[str, float] = {}
        stopping = {"now": False}

        def request_stop(*_):
            # A container stop must not kill a half-finished retention pass, so
            # the flag is checked between tasks rather than interrupting one.
            stopping["now"] = True

        signal.signal(signal.SIGTERM, request_stop)
        signal.signal(signal.SIGINT, request_stop)

        while True:
            self._tick(last_run, stopping)
            # After the pass, never before it: a mark written on entry stays
            # fresh through a tick that hangs, which is the case this exists to
            # catch (L26-RUN-02).
            write_heartbeat()
            if options["once"] or stopping["now"]:
                return
            time.sleep(interval)

    def _tick(self, last_run, stopping):
        now = time.monotonic()
        for task in SCHEDULED_TASKS:
            if stopping["now"]:
                return
            previous = last_run.get(task.command)
            if previous is not None and now - previous < task.every_seconds:
                continue

            last_run[task.command] = now
            self._run(task)

    def _run(self, task):
        started = timezone.now().isoformat(timespec="seconds")
        try:
            call_command(task.command)
        except Exception as error:  # noqa: BLE001
            # One failing task must not stop the clock for the others: a broken
            # retention pass cannot be allowed to keep checkout sessions alive.
            # QA-OPS-003: that failure still has to be visible past this
            # process's own stderr, or a task that fails on every tick looks
            # identical to one that always succeeds to the only automated
            # signal this layer has (the heartbeat, which is written
            # unconditionally after the pass and only ever answers "is the
            # loop still turning", not "did the last pass succeed").
            self.stderr.write(f"[{started}] {task.command}: {error}")
            log_event(
                logger,
                "scheduled_task.failed",
                level=logging.ERROR,
                task=task.command,
                error_type=type(error).__name__,
            )
        else:
            self.stdout.write(f"[{started}] {task.command}: ok")
