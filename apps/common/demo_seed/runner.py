from datetime import timedelta

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from apps.theory.constants import TOTAL_QUESTIONS

from .output import write_demo_seed_summary
from .schools import create_demo_school_data
from .theory import (
    create_finished_attempt,
    create_resolved_mistake_answer,
    pick_demo_questions,
)
from .users import create_demo_admin_user, create_demo_users, reset_demo_users


@transaction.atomic
def seed_demo_data(*, skip_questions: bool, skip_offers: bool, with_admin: bool):
    if not skip_questions:
        call_command("seed_theory_questions")

    if not skip_offers:
        call_command("seed_school_course_offers", reset=True)

    questions = pick_demo_questions()
    if len(questions) != TOTAL_QUESTIONS:
        raise CommandError(
            f"Expected {TOTAL_QUESTIONS} demo questions, got {len(questions)}. "
            "Run seed_theory_questions first and make sure the blueprint can "
            "be satisfied."
        )

    reset_demo_users()
    now = timezone.now()
    users = create_demo_users()

    create_demo_school_data(
        student=users["student"],
        fresh=users["fresh"],
        perfect=users["perfect"],
        manager=users["manager"],
        instructor=users["instructor"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )

    create_finished_attempt(
        user=users["student"],
        questions=questions,
        started_at=now - timedelta(days=14, minutes=35),
        wrong_orders=set(range(0, TOTAL_QUESTIONS, 2)),
    )
    create_finished_attempt(
        user=users["student"],
        questions=questions,
        started_at=now - timedelta(days=7, minutes=24),
        wrong_orders=set(range(1, TOTAL_QUESTIONS, 4)),
    )
    latest_mistake_orders = {16, 17, 18, 19, 30, 31}
    create_finished_attempt(
        user=users["student"],
        questions=questions,
        started_at=now - timedelta(days=1, minutes=18),
        wrong_orders=latest_mistake_orders,
    )
    create_resolved_mistake_answer(
        user=users["student"],
        question=questions[16],
        answered_at=now - timedelta(hours=2),
    )

    create_finished_attempt(
        user=users["perfect"],
        questions=questions,
        started_at=now - timedelta(days=2, minutes=22),
        wrong_orders=set(),
    )

    if with_admin:
        create_demo_admin_user(now=now)


def print_demo_seed_summary(command, *, with_admin: bool):
    write_demo_seed_summary(
        command.stdout,
        command.style,
        with_admin=with_admin,
    )
