from datetime import timedelta

from apps.payments.billing_documents import issue_demo_billing_document_for_session
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentScenario,
    PaymentTransactionStatus,
)
from apps.payments.constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
)
from apps.payments.events import build_provider_event_id, record_provider_event
from apps.payments.fees import calculate_commission, calculate_provider_fee
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentPayout,
    PaymentProduct,
    PaymentTransaction,
)
from apps.payments.orders import ensure_order_for_session
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.schools.models import CoursePayment, CoursePaymentStatus

from .constants import ENROLLED_USER_EMAIL


def get_course_enrollment_product():
    return PaymentProduct.objects.filter(code=COURSE_ENROLLMENT_PRODUCT_CODE).first()


def create_demo_course_checkout_session(*, enrollment, payment, now):
    product = get_course_enrollment_product()
    if product is None or payment.status != CoursePaymentStatus.SUCCEEDED:
        return None

    seller_account = ensure_school_seller_account(enrollment.school)
    commission = calculate_commission(
        amount=payment.amount,
        product=product,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        source_type="course_enrollment",
        source_id=str(enrollment.course_offer.uuid),
    )
    provider_fee = calculate_provider_fee(
        amount=payment.amount,
        product=product,
        provider=PaymentProvider.DEMO,
        source_type="course_enrollment",
        source_id=str(enrollment.course_offer.uuid),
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
            "platform_fee_amount": commission.platform_fee_amount,
            "provider_fee_amount": provider_fee.provider_fee_amount,
            "seller_amount": commission.seller_amount,
            "seller_account": seller_account,
            "commission_policy": commission.policy,
            "commission_policy_snapshot": commission.snapshot,
            "provider_fee_policy": provider_fee.policy,
            "provider_fee_policy_snapshot": provider_fee.snapshot,
            "platform_commission_rate": commission.rate,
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
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        event_id=build_provider_event_id(
            provider_reference=checkout_session.provider_reference,
            event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        ),
        checkout_session=checkout_session,
        payload={
            "status": checkout_session.status,
            "scenario": checkout_session.scenario,
            "amount": checkout_session.amount,
            "provider_fee_amount": checkout_session.provider_fee_amount,
            "currency": checkout_session.currency,
            "demoSeed": True,
            "commissionPolicyCode": checkout_session.commission_policy.code
            if checkout_session.commission_policy_id
            else "",
            "providerFeePolicyCode": checkout_session.provider_fee_policy.code
            if checkout_session.provider_fee_policy_id
            else "",
            "providerFeeAmount": checkout_session.provider_fee_amount,
        },
    )
    ensure_order_for_session(checkout_session)
    payment_transaction, _created = PaymentTransaction.objects.update_or_create(
        provider_reference=f"{checkout_session.provider_reference}-TXN-1",
        defaults={
            "checkout_session": checkout_session,
            "provider": checkout_session.provider,
            "status": PaymentTransactionStatus.SUCCEEDED,
            "amount": checkout_session.amount,
            "provider_fee_amount": checkout_session.provider_fee_amount,
            "currency": checkout_session.currency,
            "failure_reason": "",
            "processed_at": payment.paid_at,
            "metadata": {
                "scenario": checkout_session.scenario,
                "sourceType": checkout_session.source_type,
                "sourceId": checkout_session.source_id,
                "demoSeed": True,
            },
        },
    )
    issue_demo_billing_document_for_session(
        session=checkout_session,
        metadata={"demoSeed": True},
    )
    record_provider_event(
        event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        event_id=build_provider_event_id(
            provider_reference=payment_transaction.provider_reference,
            event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        ),
        checkout_session=checkout_session,
        payment_transaction=payment_transaction,
        payload={
            "status": payment_transaction.status,
            "amount": payment_transaction.amount,
            "currency": payment_transaction.currency,
            "demoSeed": True,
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
        provider_fee_amount = sum(session.provider_fee_amount for session in paid_sessions)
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
                "provider_fee_amount": provider_fee_amount,
                "seller_amount": seller_amount,
                "payout_amount": max(0, seller_amount - provider_fee_amount - 1200),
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
        if enrollment.user.email == ENROLLED_USER_EMAIL:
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
