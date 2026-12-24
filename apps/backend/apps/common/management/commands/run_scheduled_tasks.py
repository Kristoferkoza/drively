"""The ticker that makes the expiry and retention commands actually run.

A ticker rather than a task queue, which suits idempotent work with no fan-out that does not care whether it starts at 12:00 or 12:04. ponytail: one process, no per-task retry and no lock, so a slow task delays the ones behind it; a delivery worker with backoff is when a real queue earns its keep.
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
    # A refund starts PENDING, and this is the automatic half of reaching a
    # terminal status: slower than the checkout clock, nobody watching a screen
    # for it, but far from daily, real money sitting unconfirmed.
    ScheduledTask("reconcile_pending_refunds", 15 * 60),
    ScheduledTask("expire_lesson_proposals", 15 * 60),
    ScheduledTask("expire_payment_subscriptions", 60 * 60),
    # Generating first, then draining, so a reminder created on this tick goes
    # out on this tick rather than waiting for the next one.
    ScheduledTask("generate_lesson_reminders", 15 * 60),
    ScheduledTask("deliver_notification_emails", 5 * 60),
    # Retention and destruction: legally bounded, not time-critical to the
    # minute, and heavier than the expiry passes.
    ScheduledTask("destroy_expired_lesson_cards", 24 * 60 * 60),
    # The funnel log has no privacy clock - it cannot name anybody - but it grew
    # with every search and nothing deleted it.
    ScheduledTask("purge_expired_funnel_events", 24 * 60 * 60),
    # Learner inquiries do have one: a name and a phone number of somebody who
    # asked a school a question and usually never enrolled.
    ScheduledTask("purge_expired_student_leads", 24 * 60 * 60),
    # Support reports carry a contact e-mail and free text.
    ScheduledTask("purge_expired_support_reports", 24 * 60 * 60),
    # A declined or unresponsive school gave contact details for a
    # conversation that is now over.
    ScheduledTask("anonymize_expired_school_leads", 24 * 60 * 60),
    # Day-granular by their own vocabulary, so a daily pass is enough, and each
    # is idempotent by a watermark, a constraint or a period guard.
    ScheduledTask("notify_driver_zone_reminders", 24 * 60 * 60),
    ScheduledTask("notify_lesson_documentation_reminders", 24 * 60 * 60),
    ScheduledTask("notify_course_review_reminders", 24 * 60 * 60),
    ScheduledTask("notify_payment_subscriptions", 24 * 60 * 60),
    ScheduledTask("notify_driver_zone_legal_updates", 24 * 60 * 60),
    # A weekly report on a daily pass, kept weekly by its own period guard
    # rather than by the interval, so it goes out on the first day of a period.
    ScheduledTask("notify_school_weekly_reports", 24 * 60 * 60),
)


# Deliberately not on a clock. `tests/test_scheduled_commands.py` refuses any
# command on neither list, so a new one cannot quietly become a promise nobody
# keeps.
MANUAL_COMMANDS: frozenset[str] = frozenset(
    {
        # The ticker itself.
        "run_scheduled_tasks",
        # Demo data. Destructive, and run against a database somebody has just
        # confirmed they meant.
        "seed_demo_data",
        "seed_school_course_offers",
        "import_sample_theory_questions",
        # The official theory catalog, driven by a file that arrives a few times
        # a year, and run last because it recomputes hashes and bundle sizes.
        "import_theory_questions",
        "sync_theory_question_media",
        "convert_theory_question_videos",
        "refresh_theory_catalog_release",
        # Phone-sized copies of question media. Same trigger as the conversion
        # above it, a catalog that arrives a few times a year, and rerunning it
        # on unchanged media only re-reads what is already built.
        "build_theory_mobile_media",
        # Onboarding a school that is moving in, driven by a file it sends once,
        # so a clock would only re-read a file that is not there.
        "import_school_roster",
        # A census rather than a chore: it lists memberships written before the
        # card started refusing that combination, so the list only shrinks and on
        # a clock it would find the same rows nightly and exit 1 at nobody.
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
            # catch.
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
            # One failing task must not stop the clock for the others, and the
            # failure still has to be visible past this process's stderr: the
            # heartbeat only answers whether the loop is still turning.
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
