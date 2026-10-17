from dataclasses import dataclass
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.payments.billing_documents import issue_demo_billing_document_for_session
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentScenario,
    PaymentSellerAccountStatus,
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
    PaymentComplaint,
    PaymentPayout,
    PaymentProduct,
    PaymentRefund,
    PaymentTransaction,
)
from apps.payments.money import calculate_proportional_amount
from apps.payments.orders import ensure_order_for_session
from apps.payments.refunds import update_order_status_after_refund
from apps.payments.seller_accounts import (
    approve_school_seller_account,
    ensure_school_seller_account,
)
from apps.schools.models import CoursePayment, CoursePaymentStatus
from apps.schools.services.payments import sync_course_payment_refund_state

from .constants import (
    ENROLLED_USER_EMAIL,
    EXAM_READY_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
)
from .registry import register


@dataclass(frozen=True)
class CourseCheckoutConfig:
    suffix: str
    scenario: str
    status: str
    source_type: str = "course_enrollment"
    amount: int | None = None
    source_label: str = ""
    access_granted: bool = False
    failure_reason: str = ""
    transaction_status: str | None = None
    transaction_failure_reason: str = ""
    completed_delta: timedelta | None = None
    expires_delta: timedelta = timedelta(minutes=30)


def get_course_enrollment_product():
    return PaymentProduct.objects.filter(code=COURSE_ENROLLMENT_PRODUCT_CODE).first()


def get_course_payment_status(enrollment) -> str:
    if enrollment.user.email == ENROLLED_USER_EMAIL:
        return CoursePaymentStatus.FAILED
    return CoursePaymentStatus.SUCCEEDED


def get_course_payment_failure_reason(status: str) -> str:
    if status == CoursePaymentStatus.FAILED:
        return "Płatność testowa oczekuje na ponowienie."
    return ""


def get_checkout_provider_reference(*, payment, suffix: str) -> str:
    if suffix == "PRIMARY":
        return payment.provider_reference
    return f"{payment.provider_reference}-{suffix}"


def get_checkout_status_event_type(status: str) -> str | None:
    if status == CheckoutSessionStatus.SUCCEEDED:
        return PaymentProviderEventType.CHECKOUT_SUCCEEDED
    if status == CheckoutSessionStatus.FAILED:
        return PaymentProviderEventType.CHECKOUT_FAILED
    if status == CheckoutSessionStatus.CANCELLED:
        return PaymentProviderEventType.CHECKOUT_CANCELLED
    if status == CheckoutSessionStatus.EXPIRED:
        return PaymentProviderEventType.CHECKOUT_EXPIRED
    return None


def build_checkout_financials(*, amount: int, enrollment, product):
    commission = calculate_commission(
        amount=amount,
        product=product,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        source_type="course_enrollment",
        source_id=str(enrollment.course_offer.uuid),
    )
    provider_fee = calculate_provider_fee(
        amount=amount,
        product=product,
        provider=PaymentProvider.DEMO,
        source_type="course_enrollment",
        source_id=str(enrollment.course_offer.uuid),
    )
    return commission, provider_fee


def record_checkout_seed_events(*, checkout_session, payment_transaction=None):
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
            "coursePaymentSeed": True,
            "commissionPolicyCode": (
                checkout_session.commission_policy.code
                if checkout_session.commission_policy_id
                else ""
            ),
            "providerFeePolicyCode": (
                checkout_session.provider_fee_policy.code
                if checkout_session.provider_fee_policy_id
                else ""
            ),
            "providerFeeAmount": checkout_session.provider_fee_amount,
        },
    )
    status_event_type = get_checkout_status_event_type(checkout_session.status)
    if status_event_type is not None:
        record_provider_event(
            event_type=status_event_type,
            event_id=build_provider_event_id(
                provider_reference=checkout_session.provider_reference,
                event_type=status_event_type,
            ),
            checkout_session=checkout_session,
            payload={
                "status": checkout_session.status,
                "amount": checkout_session.amount,
                "currency": checkout_session.currency,
                "failureReason": checkout_session.failure_reason,
                "demoSeed": True,
                "coursePaymentSeed": True,
            },
        )

    if payment_transaction is None:
        return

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
            "failureReason": payment_transaction.failure_reason,
            "demoSeed": True,
            "coursePaymentSeed": True,
        },
    )


# Company data for demo schools. The numbers carry real checksums, because the
# panel refuses anything else and a demo that cannot pass its own validation is
# a demo that hides a bug.
def _checksum_digit(digits: str, weights: tuple[int, ...], *, modulo_ten: bool) -> str:
    total = sum(weight * int(digit) for weight, digit in zip(weights, digits, strict=False))
    remainder = total % 11
    return str(remainder % 10 if modulo_ten else remainder)


def _demo_tax_id(seed: int) -> str:
    base = f"52725595{seed % 10}"
    checksum = _checksum_digit(base, (6, 5, 7, 2, 3, 4, 5, 6, 7), modulo_ten=False)
    if checksum == "10":
        # There is no such check digit, so this base cannot become a NIP. Falls
        # back to one known to be valid rather than storing a broken number: a
        # school with no data is a truthful state, one with a wrong NIP is not.
        return "5272559528"
    return base + checksum


def _demo_registry_id(seed: int) -> str:
    base = f"1234567{seed % 10}"
    return base + _checksum_digit(base, (8, 9, 2, 3, 4, 5, 6, 7), modulo_ten=True)


def _demo_bank_account(seed: int) -> str:
    bban = f"105014451000000098765{seed % 10:03d}"
    check = 98 - int(f"{bban}252100") % 97
    return f"PL{check:02d}{bban}"


def ensure_approved_demo_seller_account(school):
    """The school's billing account, with company data and an approval on it.

    A real school reaches this through the panel and a human, and the seed puts it there directly because its story starts after onboarding.
    """
    seed = school.id or 1
    seller_account = ensure_school_seller_account(school)
    if seller_account.status == PaymentSellerAccountStatus.ACTIVE:
        return seller_account

    seller_account.tax_id = _demo_tax_id(seed)
    seller_account.registry_id = _demo_registry_id(seed)
    seller_account.bank_account = _demo_bank_account(seed)
    seller_account.company_data_submitted_at = timezone.now()
    seller_account.save(
        update_fields=["tax_id", "registry_id", "bank_account", "company_data_submitted_at"]
    )
    return approve_school_seller_account(school)


def create_demo_course_checkout_session(*, enrollment, payment, now, config, scenario_key=""):
    product = get_course_enrollment_product()
    if product is None:
        return None

    amount = config.amount if config.amount is not None else payment.amount
    seller_account = ensure_approved_demo_seller_account(enrollment.school)
    commission, provider_fee = build_checkout_financials(
        amount=amount,
        enrollment=enrollment,
        product=product,
    )
    provider_reference = get_checkout_provider_reference(
        payment=payment,
        suffix=config.suffix,
    )
    completed_at = now - config.completed_delta if config.completed_delta else None
    if config.status == CheckoutSessionStatus.SUCCEEDED and completed_at is None:
        completed_at = payment.paid_at or now
    if (
        config.status
        in (
            CheckoutSessionStatus.FAILED,
            CheckoutSessionStatus.CANCELLED,
            CheckoutSessionStatus.EXPIRED,
        )
        and completed_at is None
    ):
        completed_at = now - timedelta(hours=2)

    checkout_session, _created = PaymentCheckoutSession.objects.update_or_create(
        provider_reference=provider_reference,
        defaults={
            "user": enrollment.user,
            "product": product,
            "product_type": product.product_type,
            "access_mode": product.access_mode,
            "price": None,
            "access_duration_days": None,
            "provider": PaymentProvider.DEMO,
            "scenario": config.scenario,
            "status": config.status,
            "amount": amount,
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
            "source_type": config.source_type,
            "source_id": (
                str(enrollment.course_offer.uuid)
                if config.source_type == "course_enrollment"
                else str(enrollment.uuid)
            ),
            "source_label": config.source_label or enrollment.course_label,
            "access_granted": config.access_granted,
            "failure_reason": config.failure_reason,
            "completed_at": completed_at,
            "expires_at": now + config.expires_delta,
            "metadata": {
                "schoolUuid": str(enrollment.school.uuid),
                "courseOfferUuid": str(enrollment.course_offer.uuid),
                "courseEnrollmentUuid": str(enrollment.uuid),
                "coursePaymentUuid": str(payment.uuid),
                "checkoutSeedKind": config.suffix.lower(),
                "demoSeed": True,
                "coursePaymentSeed": True,
            },
        },
    )
    if scenario_key:
        register(scenario_key, checkout_session)
    ensure_order_for_session(checkout_session)

    payment_transaction = None
    if config.transaction_status is not None:
        payment_transaction, _created = PaymentTransaction.objects.update_or_create(
            provider_reference=f"{checkout_session.provider_reference}-TXN-1",
            defaults={
                "checkout_session": checkout_session,
                "provider": checkout_session.provider,
                "status": config.transaction_status,
                "amount": checkout_session.amount,
                "provider_fee_amount": checkout_session.provider_fee_amount,
                "currency": checkout_session.currency,
                "failure_reason": config.transaction_failure_reason,
                "processed_at": completed_at,
                "metadata": {
                    "scenario": checkout_session.scenario,
                    "sourceType": checkout_session.source_type,
                    "sourceId": checkout_session.source_id,
                    "demoSeed": True,
                    "coursePaymentSeed": True,
                },
            },
        )

    if checkout_session.status == CheckoutSessionStatus.SUCCEEDED:
        issue_demo_billing_document_for_session(
            session=checkout_session,
            metadata={"demoSeed": True, "coursePaymentSeed": True},
        )

    record_checkout_seed_events(
        checkout_session=checkout_session,
        payment_transaction=payment_transaction,
    )
    return checkout_session


def create_primary_course_checkout_session(*, enrollment, payment, now, scenario_key=""):
    if payment.status == CoursePaymentStatus.FAILED:
        return create_demo_course_checkout_session(
            enrollment=enrollment,
            payment=payment,
            now=now,
            config=CourseCheckoutConfig(
                suffix="PRIMARY",
                scenario=PaymentScenario.FAILURE,
                status=CheckoutSessionStatus.FAILED,
                access_granted=False,
                failure_reason=payment.failure_reason,
                transaction_status=PaymentTransactionStatus.FAILED,
                transaction_failure_reason=payment.failure_reason,
                completed_delta=timedelta(hours=8),
            ),
            scenario_key=scenario_key,
        )

    return create_demo_course_checkout_session(
        enrollment=enrollment,
        payment=payment,
        now=now,
        config=CourseCheckoutConfig(
            suffix="PRIMARY",
            scenario=PaymentScenario.SUCCESS,
            status=CheckoutSessionStatus.SUCCEEDED,
            access_granted=True,
            transaction_status=PaymentTransactionStatus.SUCCEEDED,
            completed_delta=timedelta(days=1),
        ),
        scenario_key=scenario_key,
    )


def create_demo_course_operational_checkouts(
    *, enrollments_by_email, payments_by_email, now, scenario_key=""
):
    retry_enrollment = enrollments_by_email.get(ENROLLED_USER_EMAIL)
    retry_payment = payments_by_email.get(ENROLLED_USER_EMAIL)
    if retry_enrollment is not None and retry_payment is not None:
        create_demo_course_checkout_session(
            enrollment=retry_enrollment,
            payment=retry_payment,
            now=now,
            config=CourseCheckoutConfig(
                suffix="RETRY-PENDING",
                scenario=PaymentScenario.PENDING,
                status=CheckoutSessionStatus.PENDING,
                source_type="course_enrollment_retry",
                source_label="Ponowienie płatności za pierwszy kurs kat. B",
                expires_delta=timedelta(hours=24),
            ),
            scenario_key=scenario_key,
        )

    paperwork_enrollment = enrollments_by_email.get(PAPERWORK_USER_EMAIL)
    paperwork_payment = payments_by_email.get(PAPERWORK_USER_EMAIL)
    if paperwork_enrollment is not None and paperwork_payment is not None:
        create_demo_course_checkout_session(
            enrollment=paperwork_enrollment,
            payment=paperwork_payment,
            now=now,
            config=CourseCheckoutConfig(
                suffix="ADJUSTMENT-ACTION",
                scenario=PaymentScenario.REQUIRES_ACTION,
                status=CheckoutSessionStatus.REQUIRES_ACTION,
                source_type="course_enrollment_adjustment",
                amount=500,
                source_label="Dopłata za wariant B automat",
                failure_reason="Wymagane potwierdzenie 3-D Secure.",
                expires_delta=timedelta(hours=12),
            ),
            scenario_key=scenario_key,
        )


def calculate_refund_split(*, session, amount: int) -> tuple[int, int, int]:
    platform_fee_amount = calculate_proportional_amount(
        base_amount=session.platform_fee_amount,
        amount=amount,
        total_amount=session.amount,
    )
    provider_fee_amount = calculate_proportional_amount(
        base_amount=session.provider_fee_amount,
        amount=amount,
        total_amount=session.amount,
    )
    seller_amount = max(0, amount - platform_fee_amount)
    return platform_fee_amount, provider_fee_amount, seller_amount


def create_demo_course_refund(
    *,
    session,
    provider_reference: str,
    amount: int,
    status: str,
    reason: str,
    now,
):
    platform_fee_amount, provider_fee_amount, seller_amount = calculate_refund_split(
        session=session,
        amount=amount,
    )
    transaction = session.transactions.filter(
        status=PaymentTransactionStatus.SUCCEEDED,
    ).first()
    refund, _created = PaymentRefund.objects.update_or_create(
        provider_reference=provider_reference,
        defaults={
            "checkout_session": session,
            "order": getattr(session, "order", None),
            "transaction": transaction,
            "seller_account": session.seller_account,
            "provider": session.provider,
            "status": status,
            "amount": amount,
            "platform_fee_amount": platform_fee_amount,
            "provider_fee_amount": provider_fee_amount,
            "seller_amount": seller_amount,
            "currency": session.currency,
            "reason": reason,
            "processed_at": (
                now - timedelta(days=1) if status == PaymentRefundStatus.SUCCEEDED else None
            ),
            "metadata": {
                "checkoutSessionUuid": str(session.uuid),
                "providerReference": session.provider_reference,
                "demoSeed": True,
                "coursePaymentSeed": True,
            },
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.REFUND_CREATED,
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=PaymentProviderEventType.REFUND_CREATED,
        ),
        checkout_session=session,
        payment_transaction=transaction,
        refund=refund,
        status=(
            PaymentProviderEventStatus.PENDING
            if status == PaymentRefundStatus.PENDING
            else PaymentProviderEventStatus.PROCESSED
        ),
        payload={
            "refundUuid": str(refund.uuid),
            "status": refund.status,
            "amount": refund.amount,
            "currency": refund.currency,
            "reason": refund.reason,
            "demoSeed": True,
            "coursePaymentSeed": True,
        },
    )
    if status == PaymentRefundStatus.SUCCEEDED:
        record_provider_event(
            event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
            event_id=build_provider_event_id(
                provider_reference=refund.provider_reference,
                event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
            ),
            checkout_session=session,
            payment_transaction=transaction,
            refund=refund,
            payload={
                "refundUuid": str(refund.uuid),
                "platformFeeAmount": refund.platform_fee_amount,
                "providerFeeAmount": refund.provider_fee_amount,
                "sellerAmount": refund.seller_amount,
                "demoSeed": True,
                "coursePaymentSeed": True,
            },
        )
        update_order_status_after_refund(session)
        # The seed writes refund rows directly (bypassing the refund service),
        # so the schools-side mirror has to be pulled up explicitly.
        sync_course_payment_refund_state(session)
    return refund


def get_payments_staff_user():
    return get_user_model().objects.filter(email=PAYMENTS_STAFF_USER_EMAIL).first()


def upsert_demo_course_complaint(
    *,
    session,
    subject: str,
    complaint_type: str,
    status: str,
    message: str,
    requested_amount: int | None,
    refund=None,
    handled_by=None,
    resolution_note: str = "",
    now,
):
    is_final = status in {
        PaymentComplaintStatus.RESOLVED,
        PaymentComplaintStatus.REJECTED,
        PaymentComplaintStatus.CANCELLED,
    }
    complaint, _created = PaymentComplaint.objects.update_or_create(
        user=session.user,
        checkout_session=session,
        subject=subject,
        defaults={
            "complaint_type": complaint_type,
            "status": status,
            "message": message,
            "contact_email": session.user.email,
            "requested_amount": requested_amount,
            "currency": session.currency,
            "refund": refund,
            "handled_by": handled_by,
            "handled_at": now - timedelta(hours=6) if handled_by is not None else None,
            "resolved_at": now - timedelta(hours=6) if is_final else None,
            "resolution_note": resolution_note,
            "metadata": {"demoSeed": True, "coursePaymentSeed": True},
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.COMPLAINT_CREATED,
        event_id=f"complaint:{complaint.uuid}:course-demo-created",
        checkout_session=session,
        provider=PaymentProvider.MANUAL,
        payload={
            "complaintUuid": str(complaint.uuid),
            "status": complaint.status,
            "requestedAmount": complaint.requested_amount,
            "refundUuid": str(refund.uuid) if refund is not None else "",
            "demoSeed": True,
            "coursePaymentSeed": True,
        },
    )
    if handled_by is not None:
        record_provider_event(
            event_type=PaymentProviderEventType.COMPLAINT_UPDATED,
            event_id=f"complaint:{complaint.uuid}:course-demo-updated",
            checkout_session=session,
            provider=PaymentProvider.MANUAL,
            payload={
                "complaintUuid": str(complaint.uuid),
                "status": complaint.status,
                "actorEmail": handled_by.email,
                "note": resolution_note,
                "refundUuid": str(refund.uuid) if refund is not None else "",
                "demoSeed": True,
                "coursePaymentSeed": True,
            },
        )
    return complaint


def create_demo_course_refund_and_complaint_states(*, sessions_by_email, now):
    payments_staff = get_payments_staff_user()

    failed_exam_session = sessions_by_email.get(FAILED_EXAM_USER_EMAIL)
    if failed_exam_session is not None:
        refund_amount = min(800, max(1, failed_exam_session.amount // 5))
        refund = create_demo_course_refund(
            session=failed_exam_session,
            provider_reference=f"{failed_exam_session.provider_reference}-REFUND-PARTIAL",
            amount=refund_amount,
            status=PaymentRefundStatus.SUCCEEDED,
            reason="Częściowy zwrot za niewykorzystane jazdy doszkalające.",
            now=now,
        )
        upsert_demo_course_complaint(
            session=failed_exam_session,
            subject="Zwrot za niewykorzystane jazdy doszkalające",
            complaint_type=PaymentComplaintType.REFUND_REQUEST,
            status=PaymentComplaintStatus.RESOLVED,
            message=(
                "Kursant wykorzystał część pakietu po nieudanym egzaminie WORD "
                "i prosi o zwrot za pozostałe godziny."
            ),
            requested_amount=refund_amount,
            refund=refund,
            handled_by=payments_staff,
            resolution_note="Zaakceptowano częściowy zwrot w demo workflow.",
            now=now,
        )

    exam_ready_session = sessions_by_email.get(EXAM_READY_USER_EMAIL)
    if exam_ready_session is not None:
        refund_amount = min(300, max(1, exam_ready_session.amount // 10))
        refund = create_demo_course_refund(
            session=exam_ready_session,
            provider_reference=f"{exam_ready_session.provider_reference}-REFUND-PENDING",
            amount=refund_amount,
            status=PaymentRefundStatus.PENDING,
            reason="Weryfikacja korekty po zmianie terminu egzaminu WORD.",
            now=now,
        )
        upsert_demo_course_complaint(
            session=exam_ready_session,
            subject="Korekta płatności po zmianie terminu egzaminu WORD",
            complaint_type=PaymentComplaintType.REFUND_REQUEST,
            status=PaymentComplaintStatus.IN_REVIEW,
            message=(
                "Kursant ma zaliczoną teorię WORD i prosi o sprawdzenie korekty "
                "po przeniesieniu praktyki."
            ),
            requested_amount=refund_amount,
            refund=refund,
            handled_by=payments_staff,
            resolution_note="Sprawa weryfikowana przez staff płatności.",
            now=now,
        )

    # Partial, not full: the learner is still on an active course with an
    # instalment due, and a full refund beside it read as a contradiction.
    paperwork_session = sessions_by_email.get(PAPERWORK_USER_EMAIL)
    if paperwork_session is not None:
        refund_amount = min(400, max(1, paperwork_session.amount // 10))
        refund = create_demo_course_refund(
            session=paperwork_session,
            provider_reference=f"{paperwork_session.provider_reference}-REFUND-MATERIALS",
            amount=refund_amount,
            status=PaymentRefundStatus.SUCCEEDED,
            reason="Częściowy zwrot za pakiet materiałów, z którego kursant zrezygnował.",
            now=now,
        )
        upsert_demo_course_complaint(
            session=paperwork_session,
            subject="Zwrot za niewykorzystany pakiet materiałów",
            complaint_type=PaymentComplaintType.REFUND_REQUEST,
            status=PaymentComplaintStatus.RESOLVED,
            message=(
                "Kursant zrezygnował z pakietu materiałów szkoleniowych "
                "i poprosił o zwrot jego ceny."
            ),
            requested_amount=refund_amount,
            refund=refund,
            handled_by=payments_staff,
            resolution_note="Zaakceptowano częściowy zwrot w demo workflow.",
            now=now,
        )

    passed_session = sessions_by_email.get(PASSED_USER_EMAIL)
    if passed_session is not None:
        upsert_demo_course_complaint(
            session=passed_session,
            subject="Prośba o fakturę za zakończony kurs",
            complaint_type=PaymentComplaintType.INVOICE_REQUEST,
            status=PaymentComplaintStatus.NEW,
            message="Kursant po zdanym egzaminie prosi o dokument sprzedaży.",
            requested_amount=None,
            now=now,
        )


def create_demo_provider_payouts(*, enrollments, now, scenario_key=""):
    seller_accounts = {
        ensure_approved_demo_seller_account(enrollment.school)
        for enrollment in enrollments
        if enrollment.payment.status == CoursePaymentStatus.SUCCEEDED
    }

    for seller_account in seller_accounts:
        paid_sessions = PaymentCheckoutSession.objects.filter(
            seller_account=seller_account,
            status=CheckoutSessionStatus.SUCCEEDED,
        )
        succeeded_refunds = PaymentRefund.objects.filter(
            seller_account=seller_account,
            status=PaymentRefundStatus.SUCCEEDED,
        )
        gross_amount = sum(session.amount for session in paid_sessions)
        platform_fee_amount = sum(session.platform_fee_amount for session in paid_sessions)
        provider_fee_amount = sum(session.provider_fee_amount for session in paid_sessions)
        seller_amount = sum(session.seller_amount for session in paid_sessions)
        refunded_seller_amount = sum(refund.seller_amount for refund in succeeded_refunds)
        if seller_amount <= 0:
            continue

        paid_payout, _created = PaymentPayout.objects.update_or_create(
            seller_account=seller_account,
            period_start=(now - timedelta(days=30)).date(),
            period_end=(now - timedelta(days=1)).date(),
            defaults={
                "status": PaymentPayoutStatus.PAID,
                "gross_amount": gross_amount,
                "platform_fee_amount": platform_fee_amount,
                "provider_fee_amount": provider_fee_amount,
                "seller_amount": seller_amount,
                "payout_amount": max(
                    0,
                    seller_amount - refunded_seller_amount - provider_fee_amount - 1200,
                ),
                "currency": seller_account.currency,
                "payout_reference": f"DEMO-PROVIDER-PAYOUT-{seller_account.source_id[:8]}",
                "paid_at": now - timedelta(days=1),
                "notes": "Rozliczenie pokazowe na potrzeby prezentacji finansów szkoły.",
                "metadata": {
                    "demoSeed": True,
                    "coursePaymentSeed": True,
                    "refundedSellerAmount": refunded_seller_amount,
                },
            },
        )
        if scenario_key:
            register(scenario_key, paid_payout)

        pending_sessions = PaymentCheckoutSession.objects.filter(
            seller_account=seller_account,
            status__in=(CheckoutSessionStatus.PENDING, CheckoutSessionStatus.REQUIRES_ACTION),
        )
        pending_gross_amount = sum(session.amount for session in pending_sessions)
        if pending_gross_amount <= 0:
            continue
        pending_platform_fee_amount = sum(
            session.platform_fee_amount for session in pending_sessions
        )
        pending_provider_fee_amount = sum(
            session.provider_fee_amount for session in pending_sessions
        )
        pending_seller_amount = sum(session.seller_amount for session in pending_sessions)
        pending_payout, _created = PaymentPayout.objects.update_or_create(
            seller_account=seller_account,
            period_start=now.date(),
            period_end=(now + timedelta(days=14)).date(),
            defaults={
                "status": PaymentPayoutStatus.PENDING,
                "gross_amount": pending_gross_amount,
                "platform_fee_amount": pending_platform_fee_amount,
                "provider_fee_amount": pending_provider_fee_amount,
                "seller_amount": pending_seller_amount,
                "payout_amount": max(
                    0,
                    pending_seller_amount - pending_provider_fee_amount,
                ),
                "currency": seller_account.currency,
                "payout_reference": f"DEMO-PROVIDER-PAYOUT-PENDING-{seller_account.source_id[:8]}",
                "scheduled_at": now + timedelta(days=3),
                "paid_at": None,
                "notes": "Pokazowa partia rozliczeń oczekujących na potrzeby prezentacji finansów szkoły.",
                "metadata": {"demoSeed": True, "coursePaymentSeed": True},
            },
        )
        if scenario_key:
            register(scenario_key, pending_payout)


def create_demo_payments(*, enrollments, now, scenario_key="", presentation=False):
    # A presentation's instalment course is paid at the office; a checkout
    # beside its plan counted the price twice.
    if presentation:
        enrollments = [item for item in enrollments if not item.installments.exists()]
    sessions_by_email = {}
    payments_by_email = {}
    enrollments_by_email = {}

    for index, enrollment in enumerate(enrollments, start=1):
        amount = enrollment.total_price or 0
        status = get_course_payment_status(enrollment)
        paid_at = now - timedelta(days=index) if status == CoursePaymentStatus.SUCCEEDED else None

        # The reference carries the course label as well as the category: with
        # two courses of one category, a reference of (e-mail, category) made the
        # second steal the first one's payment.
        payment, _created = CoursePayment.objects.update_or_create(
            provider_reference=(
                f"DEMO-PAYMENT-{enrollment.user.email}-{enrollment.category}"
                f"-{enrollment.course_label}"
            ),
            defaults={
                "user": enrollment.user,
                "course_offer": enrollment.course_offer,
                "enrollment": enrollment,
                "amount": amount,
                "provider": "DEMO",
                "status": status,
                "failure_reason": get_course_payment_failure_reason(status),
                "paid_at": paid_at,
            },
        )
        if scenario_key:
            register(scenario_key, payment)
        payments_by_email[enrollment.user.email] = payment
        enrollments_by_email[enrollment.user.email] = enrollment
        session = create_primary_course_checkout_session(
            enrollment=enrollment,
            payment=payment,
            now=now,
            scenario_key=scenario_key,
        )
        if session is not None:
            sessions_by_email[enrollment.user.email] = session

    create_demo_course_operational_checkouts(
        enrollments_by_email=enrollments_by_email,
        payments_by_email=payments_by_email,
        now=now,
        scenario_key=scenario_key,
    )
    # A pilot takes no payment online, so a course refund there only raises questions.
    if not presentation:
        create_demo_course_refund_and_complaint_states(
            sessions_by_email=sessions_by_email,
            now=now,
        )
    create_demo_provider_payouts(enrollments=enrollments, now=now, scenario_key=scenario_key)
