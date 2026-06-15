from datetime import timedelta

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from apps.payments.catalog_sync import sync_payment_catalog
from apps.theory.constants import TOTAL_QUESTIONS

from .driver_zone import create_demo_driver_zone_posts
from .driver_zone_career_goals import create_demo_driver_zone_career_goals
from .driver_zone_exam_mistakes import create_demo_driver_zone_exam_mistakes
from .driver_zone_glossary import create_demo_driver_zone_glossary_terms
from .output import write_demo_seed_summary
from .payment_promotions import create_demo_promotion_codes
from .payment_showcase import create_demo_payment_showcase
from .schools import create_demo_school_data
from .theory import (
    create_finished_attempt,
    create_resolved_mistake_answer,
    pick_demo_questions,
)
from .users import create_demo_admin_user, create_demo_users, reset_demo_users


@transaction.atomic
def seed_demo_data(*, skip_offers: bool, with_admin: bool):
    if not skip_offers:
        call_command("seed_school_course_offers", reset=True)

    questions = pick_demo_questions()
    if len(questions) != TOTAL_QUESTIONS:
        raise CommandError(
            f"Expected {TOTAL_QUESTIONS} demo questions, got {len(questions)}. "
            "Import the official theory question catalog before running "
            "seed_demo_data and make sure the exam blueprint can be satisfied."
        )

    reset_demo_users()
    sync_payment_catalog()
    now = timezone.now()
    create_demo_promotion_codes(now=now)
    users = create_demo_users()

    create_demo_school_data(
        student=users["student"],
        enrolled=users["enrolled"],
        passed=users["passed"],
        manager=users["manager"],
        instructor=users["instructor"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )
    create_demo_driver_zone_glossary_terms()
    create_demo_driver_zone_exam_mistakes()
    create_demo_driver_zone_career_goals()
    create_demo_driver_zone_posts(
        editorial_author=users["manager"],
        material_author=users["instructor"],
        job_author=users["manager"],
        user_state_users=(
            users["student"],
            users["theory_heavy"],
            users["enrolled"],
            users["passed"],
            users["candidate"],
        ),
        now=now,
    )
    create_demo_payment_showcase(users=users, now=now)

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
        user=users["passed"],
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
