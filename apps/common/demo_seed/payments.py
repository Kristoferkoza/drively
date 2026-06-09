from datetime import timedelta

from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentScenario,
)
from apps.payments.constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
)
from apps.payments.models import PaymentCheckoutSession, PaymentPayout, PaymentProduct
from apps.payments.services import calculate_platform_fee, ensure_school_seller_account
from apps.schools.models import CoursePayment, CoursePaymentStatus

from .constants import FRESH_USER_EMAIL


def get_course_enrollment_product():
    return PaymentProduct.objects.filter(code=COURSE_ENROLLMENT_PRODUCT_CODE).first()


def create_demo_course_checkout_session(*, enrollment, payment, now):
    product = get_course_enrollment_product()
    if product is None or payment.status != CoursePaymentStatus.SUCCEEDED:
        return None

    seller_account = ensure_school_seller_account(enrollment.school)
    platform_fee_amount = calculate_platform_fee(
        payment.amount,
        COURSE_ENROLLMENT_COMMISSION_RATE,
    )
    checkout_session, _created = PaymentCheckoutSession.objects.update_or_create(
        provider_reference=payment.provider_reference,
        defaults={
            "user": enrollment.user,
            "product": product,
            "price": None,
            "provider": PaymentProvider.DEMO,
            "scenario": PaymentScenario.SUCCESS,
            "status": CheckoutSessionStatus.SUCCEEDED,
            "amount": payment.amount,
            "currency": "PLN",
            "platform_fee_amount": platform_fee_amount,
            "seller_amount": payment.amount - platform_fee_amount,
            "seller_account": seller_account,
            "platform_commission_rate": COURSE_ENROLLMENT_COMMISSION_RATE,
            "source_type": "course_enrollment",
            "source_id": str(enrollment.course_offer.uuid),
            "source_label": enrollment.course_label,
            "access_granted": True,
            "failure_reason": "",
            "completed_at": payment.paid_at,
            "expires_at": now + timedelta(minutes=30),
            "metadata": {
                "schoolUuid": str(enrollment.school.uuid),
                "courseOfferUuid": str(enrollment.course_offer.uuid),
                "demoSeed": True,
            },
        },
    )
    return checkout_session


def create_demo_provider_payouts(*, enrollments, now):
    seller_accounts = {
        ensure_school_seller_account(enrollment.school)
        for enrollment in enrollments
        if enrollment.payment.status == CoursePaymentStatus.SUCCEEDED
    }

    for seller_account in seller_accounts:
        paid_sessions = PaymentCheckoutSession.objects.filter(
            seller_account=seller_account,
            status=CheckoutSessionStatus.SUCCEEDED,
        )
        seller_amount = sum(session.seller_amount for session in paid_sessions)
        gross_amount = sum(session.amount for session in paid_sessions)
        platform_fee_amount = sum(session.platform_fee_amount for session in paid_sessions)
        if seller_amount <= 0:
            continue

        PaymentPayout.objects.update_or_create(
            seller_account=seller_account,
            period_start=(now - timedelta(days=30)).date(),
            period_end=(now - timedelta(days=1)).date(),
            defaults={
                "status": PaymentPayoutStatus.PAID,
                "gross_amount": gross_amount,
                "platform_fee_amount": platform_fee_amount,
                "provider_fee_amount": 0,
                "seller_amount": seller_amount,
                "payout_amount": min(seller_amount, max(0, seller_amount - 1200)),
                "currency": seller_account.currency,
                "payout_reference": f"DEMO-PROVIDER-PAYOUT-{seller_account.source_id[:8]}",
                "paid_at": now - timedelta(days=1),
                "notes": "Demo provider settlement for school finance presentation.",
                "metadata": {"demoSeed": True},
            },
        )


def create_demo_payments(*, enrollments, now):
    for index, enrollment in enumerate(enrollments, start=1):
        amount = enrollment.total_price or 0
        status = CoursePaymentStatus.SUCCEEDED
        paid_at = now - timedelta(days=index)
        if enrollment.user.email == FRESH_USER_EMAIL:
            status = CoursePaymentStatus.FAILED
            paid_at = None

        payment, _created = CoursePayment.objects.update_or_create(
            provider_reference=f"DEMO-PAYMENT-{enrollment.user.email}-{enrollment.category}",
            defaults={
                "user": enrollment.user,
                "course_offer": enrollment.course_offer,
                "enrollment": enrollment,
                "amount": amount,
                "provider": "DEMO",
                "status": status,
                "failure_reason": "Płatność testowa oczekuje na ponowienie."
                if status == CoursePaymentStatus.FAILED
                else "",
                "paid_at": paid_at,
            },
        )
        create_demo_course_checkout_session(
            enrollment=enrollment,
            payment=payment,
            now=now,
        )

    create_demo_provider_payouts(enrollments=enrollments, now=now)
