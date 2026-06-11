from datetime import timedelta
from decimal import Decimal

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import transaction
from django.utils import timezone

from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.choices import (
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentProductType,
    PaymentPromotionDiscountType,
)
from apps.payments.complaints import update_payment_complaint_status
from apps.payments.constants import (
    COURSE_ENROLLMENT_PRODUCT_CODE,
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.entitlements import grant_manual_entitlement
from apps.payments.models import (
    PaymentComplaint,
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentSubscription,
)
from apps.payments.checkouts import create_checkout_session_for_price
from apps.payments.subscriptions import expire_payment_subscriptions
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


def create_demo_promotion_codes(*, now):
    theory_product = PaymentProduct.objects.filter(
        product_type=PaymentProductType.THEORY_ACCESS,
        is_active=True,
    ).first()
    premium_product = PaymentProduct.objects.filter(
        product_type=PaymentProductType.PREMIUM_ACCESS,
        is_active=True,
    ).first()
    course_product = PaymentProduct.objects.filter(code=COURSE_ENROLLMENT_PRODUCT_CODE).first()

    PaymentPromotionCode.objects.update_or_create(
        code="THEORY20",
        defaults={
            "name": "20% rabatu na teorię",
            "description": "Kod demonstracyjny obniżający cenę planów teorii o 20%.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("20.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.THEORY_ACCESS,
            "applies_to_product": None,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": None,
            "max_redemptions_per_user": 3,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=60),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "theory-discount-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="MATERIAL100",
        defaults={
            "name": "Darmowy materiał edukacyjny",
            "description": "Kod demonstracyjny obniżający zakup materiału do 0 PLN.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("100.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.DRIVER_ZONE_MATERIAL,
            "applies_to_product": None,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": 200,
            "max_redemptions_per_user": 1,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=30),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "material-free-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="PREMIUM3",
        defaults={
            "name": "3 dni Premium za darmo",
            "description": "Samodzielny kod demonstracyjny nadający krótki dostęp Premium.",
            "discount_type": PaymentPromotionDiscountType.NONE,
            "discount_percent": Decimal("0.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": False,
            "applies_to_product_type": "",
            "applies_to_product": premium_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": premium_product,
            "bonus_entitlement_code": PREMIUM_ACCESS_ENTITLEMENT,
            "bonus_entitlement_label": "Promocyjny Premium 3 dni",
            "bonus_duration_days": 3,
            "max_redemptions": 500,
            "max_redemptions_per_user": 1,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=90),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "premium-trial-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="KURS-TEORIA7",
        defaults={
            "name": "Tydzień teorii po zakupie kursu",
            "description": "Kod demonstracyjny dodający bonusowy dostęp do teorii po zakupie kursu.",
            "discount_type": PaymentPromotionDiscountType.NONE,
            "discount_percent": Decimal("0.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.COURSE_ENROLLMENT,
            "applies_to_product": course_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": theory_product,
            "bonus_entitlement_code": THEORY_ACCESS_ENTITLEMENT,
            "bonus_entitlement_label": "Bonusowa teoria po zakupie kursu",
            "bonus_duration_days": 7,
            "max_redemptions": None,
            "max_redemptions_per_user": 1,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=120),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "course-theory-bonus-demo"},
        },
    )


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
    premium_result = create_checkout_session_for_price(
        user=users["perfect"],
        price_code="premium-yearly",
        source_type="demo_seed",
        source_label="Demo Premium",
    )
    PaymentComplaint.objects.update_or_create(
        user=users["perfect"],
        checkout_session=premium_result.session,
        subject="Prośba o korektę danych do płatności",
        defaults={
            "complaint_type": PaymentComplaintType.INVOICE_REQUEST,
            "status": PaymentComplaintStatus.IN_REVIEW,
            "message": (
                "Demo zgłoszenia płatniczego: użytkownik prosi o weryfikację "
                "danych widocznych przy zakupie planu Premium."
            ),
            "contact_email": users["perfect"].email,
            "requested_amount": None,
            "currency": premium_result.session.currency,
            "metadata": {"demoSeed": True, "scenario": "payment-complaint"},
        },
    )
    refund_demo_result = create_checkout_session_for_price(
        user=users["candidate"],
        price_code="theory-monthly",
        source_type="demo_seed",
        source_label="Demo zwrotu po reklamacji",
    )
    refund_complaint, _created = PaymentComplaint.objects.update_or_create(
        user=users["candidate"],
        checkout_session=refund_demo_result.session,
        subject="Prośba o zwrot za plan teorii",
        defaults={
            "complaint_type": PaymentComplaintType.REFUND_REQUEST,
            "status": PaymentComplaintStatus.NEW,
            "message": (
                "Demo zaakceptowanej reklamacji: użytkownik kupił plan teorii "
                "omyłkowo i support tworzy powiązany zwrot."
            ),
            "contact_email": users["candidate"].email,
            "requested_amount": refund_demo_result.session.amount,
            "currency": refund_demo_result.session.currency,
            "metadata": {"demoSeed": True, "scenario": "payment-refund-complaint"},
        },
    )
    if refund_complaint.refund_id is None:
        update_payment_complaint_status(
            complaint=refund_complaint,
            status=PaymentComplaintStatus.RESOLVED,
            actor=users["support"],
            resolution_note="Demo: reklamacja zaakceptowana i zwrot utworzony przez support.",
            create_refund=True,
            refund_amount=refund_demo_result.session.amount,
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
