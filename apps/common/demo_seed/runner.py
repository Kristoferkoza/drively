from datetime import timedelta

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import PaymentEntitlement, PaymentSubscription
from apps.payments.services import (
    create_checkout_session_for_price,
    expire_payment_subscriptions,
    grant_manual_entitlement,
    sync_payment_catalog,
)
from apps.theory.constants import TOTAL_QUESTIONS

from .driver_zone import create_demo_driver_zone_posts
from .output import write_demo_seed_summary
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
    create_demo_driver_zone_posts(
        editorial_author=users["manager"],
        material_author=users["instructor"],
        job_author=users["manager"],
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
    create_checkout_session_for_price(
        user=users["perfect"],
        price_code="premium-yearly",
        source_type="demo_seed",
        source_label="Demo Premium",
    )
    expired_result = create_checkout_session_for_price(
        user=users["fresh"],
        price_code="theory-14-days",
        source_type="demo_seed",
        source_label="Wygasły plan teorii demo",
    )
    expired_subscription_start = now - timedelta(days=16)
    expired_subscription_end = now - timedelta(days=2)
    PaymentSubscription.objects.filter(
        checkout_session=expired_result.session,
    ).update(
        current_period_start=expired_subscription_start,
        current_period_end=expired_subscription_end,
    )
    PaymentEntitlement.objects.filter(
        checkout_session=expired_result.session,
    ).update(
        starts_at=expired_subscription_start,
        expires_at=expired_subscription_end,
    )
    expire_payment_subscriptions(now=now, batch_size=20)

    grant_manual_entitlement(
        user=users["candidate"],
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Promocyjny dostęp do teorii",
        starts_at=now,
        expires_at=now + timedelta(days=7),
        granted_by=users["support"],
        reason="Demo grant do prezentacji ręcznie nadanego dostępu.",
        reference="DEMO-MANUAL-THEORY-7D",
        metadata={"demoSeed": True, "campaign": "manual-access-demo"},
    )

    if with_admin:
        create_demo_admin_user(now=now)


def print_demo_seed_summary(command, *, with_admin: bool):
    write_demo_seed_summary(
        command.stdout,
        command.style,
        with_admin=with_admin,
    )
