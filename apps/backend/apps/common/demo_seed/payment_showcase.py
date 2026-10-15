from datetime import timedelta

from django.utils import timezone

from apps.payments.billing_documents import issue_demo_billing_document_for_session
from apps.payments.checkouts import (
    create_checkout_session_for_price,
    create_dynamic_checkout_session,
)
from apps.payments.choices import (
    PaymentBillingDocumentStatus,
    PaymentBillingDocumentType,
    PaymentComplaintStatus,
    PaymentComplaintType,
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentRefundStatus,
    PaymentRefundType,
    PaymentScenario,
    PaymentSellerAccountType,
    PaymentSubscriptionStatus,
)
from apps.payments.complaints import (
    can_decide_payment_complaint,
    can_reopen_payment_complaint,
    create_payment_complaint,
    reopen_payment_complaint,
    update_payment_complaint_status,
)
from apps.payments.constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.entitlements import grant_manual_entitlement
from apps.payments.models import (
    PaymentComplaint,
    PaymentEntitlement,
    PaymentPayout,
    PaymentRefund,
    PaymentSellerAccount,
    PaymentSubscription,
)
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from apps.payments.subscriptions import (
    cancel_subscription_at_period_end,
    expire_payment_subscriptions,
)


def create_demo_price_checkout(*, user, price_code: str, scenario: str, label: str, key: str):
    return create_checkout_session_for_price(
        user=user,
        price_code=price_code,
        scenario=scenario,
        source_type="demo_seed",
        source_id=key,
        source_label=label,
        idempotency_key=f"demo-seed-{key}",
        metadata={"demoSeed": True, "scenario": key},
    )


def get_or_create_demo_complaint(
    *,
    user,
    checkout_session,
    complaint_type: str,
    subject: str,
    message: str,
    requested_amount: int | None = None,
) -> PaymentComplaint:
    complaint = PaymentComplaint.objects.filter(
        checkout_session=checkout_session,
        subject=subject,
    ).first()
    if complaint is None:
        return create_payment_complaint(
            user=user,
            checkout_session=checkout_session,
            complaint_type=complaint_type,
            subject=subject,
            message=message,
            contact_email=user.email,
            requested_amount=requested_amount,
        )

    complaint.complaint_type = complaint_type
    complaint.message = message
    complaint.contact_email = user.email
    complaint.requested_amount = requested_amount
    complaint.currency = checkout_session.currency
    complaint.metadata = {**(complaint.metadata or {}), "demoSeed": True}
    complaint.save(
        update_fields=(
            "complaint_type",
            "message",
            "contact_email",
            "requested_amount",
            "currency",
            "metadata",
            "updated_at",
        )
    )
    return complaint


def set_demo_complaint_status(*, complaint, support, actor=None, **decision) -> None:
    # Browser QA closes demo complaints, and a closed one changes only after a reopen;
    # one that created a refund keeps its decision.
    if not can_decide_payment_complaint(complaint):
        if not can_reopen_payment_complaint(complaint):
            return
        reopen_payment_complaint(complaint=complaint, actor=support)
    update_payment_complaint_status(complaint=complaint, actor=actor or support, **decision)


def create_demo_payment_complaints(*, users, now, premium_session, refund_session, failed_session):
    support = users["payments_staff"]

    invoice_complaint = get_or_create_demo_complaint(
        user=users["passed"],
        checkout_session=premium_session,
        complaint_type=PaymentComplaintType.INVOICE_REQUEST,
        subject="Prośba o korektę danych do płatności",
        message=(
            "Demo zgłoszenia płatniczego: użytkownik prosi o weryfikację "
            "danych widocznych przy zakupie planu Premium."
        ),
    )
    if invoice_complaint.status != PaymentComplaintStatus.IN_REVIEW:
        set_demo_complaint_status(
            complaint=invoice_complaint,
            support=support,
            status=PaymentComplaintStatus.IN_REVIEW,
            resolution_note="Demo: sprawa jest weryfikowana przez support.",
        )

    refund_complaint = get_or_create_demo_complaint(
        user=users["candidate"],
        checkout_session=refund_session,
        complaint_type=PaymentComplaintType.REFUND_REQUEST,
        subject="Prośba o zwrot za plan teorii",
        message=(
            "Demo zaakceptowanej reklamacji: użytkownik kupił plan teorii "
            "omyłkowo i support tworzy powiązany zwrot."
        ),
        requested_amount=refund_session.amount,
    )
    if refund_complaint.refund_id is None:
        set_demo_complaint_status(
            complaint=refund_complaint,
            support=support,
            status=PaymentComplaintStatus.RESOLVED,
            resolution_note="Demo: reklamacja zaakceptowana i zwrot utworzony przez support.",
            create_refund=True,
            refund_amount=refund_session.amount,
            refund_type=PaymentRefundType.WITHDRAWAL,
        )

    # Left in review on purpose and never given a refund: the admin dialog that
    # creates one only renders for a REFUND_REQUEST that still has none, so
    # without this row the whole refund-from-complaint path is unreachable.
    open_refund_complaint = get_or_create_demo_complaint(
        user=users["passed"],
        checkout_session=premium_session,
        complaint_type=PaymentComplaintType.REFUND_REQUEST,
        subject="Prośba o zwrot za niewykorzystany dostęp Premium",
        message=(
            "Demo reklamacji czekającej na decyzję: zwrot nie został jeszcze "
            "utworzony, więc support widzi akcję jego wystawienia."
        ),
        requested_amount=premium_session.amount,
    )
    if open_refund_complaint.status != PaymentComplaintStatus.IN_REVIEW:
        set_demo_complaint_status(
            complaint=open_refund_complaint,
            support=support,
            status=PaymentComplaintStatus.IN_REVIEW,
            resolution_note="Demo: sprawa czeka na decyzję o zwrocie.",
        )

    rejected_complaint = get_or_create_demo_complaint(
        user=users["enrolled"],
        checkout_session=failed_session,
        complaint_type=PaymentComplaintType.ACCESS_PROBLEM,
        subject="Nie widzę dostępu po odrzuconej płatności",
        message=(
            "Demo odrzuconej sprawy: płatność ma status FAILED, więc support "
            "wyjaśnia użytkownikowi, że dostęp nie może zostać nadany."
        ),
    )
    if rejected_complaint.status != PaymentComplaintStatus.REJECTED:
        set_demo_complaint_status(
            complaint=rejected_complaint,
            support=support,
            status=PaymentComplaintStatus.REJECTED,
            resolution_note=(
                "Demo: dostęp nie został nadany, bo operator odrzucił płatność. "
                "Użytkownik powinien utworzyć nowy checkout."
            ),
        )

    cancelled_complaint = get_or_create_demo_complaint(
        user=users["passed"],
        checkout_session=premium_session,
        complaint_type=PaymentComplaintType.OTHER,
        subject="Demo anulowanego zgłoszenia użytkownika",
        message="Użytkownik sam anulował sprawę po znalezieniu dokumentu w historii płatności.",
    )
    if cancelled_complaint.status != PaymentComplaintStatus.CANCELLED:
        set_demo_complaint_status(
            complaint=cancelled_complaint,
            support=support,
            status=PaymentComplaintStatus.CANCELLED,
            actor=users["passed"],
            resolution_note="Demo: zgłoszenie anulowane przez użytkownika.",
        )

    PaymentComplaint.objects.filter(pk=cancelled_complaint.pk).update(
        created_at=now - timedelta(days=5),
    )


def create_demo_subscription_states(*, users, now):
    # Not the student: their school opens theory for the course, and a plan of
    # their own beside it gave "/teoria" a different end date than the school panel.
    cancelled_result = create_demo_price_checkout(
        user=users["theory_heavy"],
        price_code="theory-quarterly",
        scenario=PaymentScenario.SUCCESS,
        label="Demo anulowania odnowienia teorii",
        key="subscription-cancelled-at-period-end",
    )
    subscription = getattr(cancelled_result.session, "subscription", None)
    if subscription is not None and not subscription.cancel_at_period_end:
        cancel_subscription_at_period_end(
            user=users["theory_heavy"],
            subscription_uuid=subscription.uuid,
            reason="Demo: użytkownik wyłączył odnowienie, ale zachowuje dostęp do końca okresu.",
        )

    past_due_result = create_demo_price_checkout(
        user=users["enrolled"],
        price_code="premium-monthly",
        scenario=PaymentScenario.SUCCESS,
        label="Demo Premium wymagające płatności",
        key="subscription-past-due",
    )
    PaymentSubscription.objects.filter(checkout_session=past_due_result.session).update(
        status=PaymentSubscriptionStatus.PAST_DUE,
        current_period_start=now - timedelta(days=33),
        current_period_end=now - timedelta(days=3),
        metadata={
            "provider": past_due_result.session.provider,
            "providerReference": past_due_result.session.provider_reference,
            "demoSeed": True,
            "scenario": "past_due",
        },
    )

    expired_result = create_demo_price_checkout(
        user=users["enrolled"],
        price_code="theory-14-days",
        scenario=PaymentScenario.SUCCESS,
        label="Wygasły plan teorii demo",
        key="subscription-expired",
    )
    expired_subscription_start = now - timedelta(days=16)
    expired_subscription_end = now - timedelta(days=2)
    PaymentSubscription.objects.filter(checkout_session=expired_result.session).update(
        current_period_start=expired_subscription_start,
        current_period_end=expired_subscription_end,
    )
    PaymentEntitlement.objects.filter(checkout_session=expired_result.session).update(
        starts_at=expired_subscription_start,
        expires_at=expired_subscription_end,
    )
    expire_payment_subscriptions(now=now, batch_size=20)


def create_demo_refund_states(*, users):
    demo_result = create_dynamic_checkout_session(
        user=users["student"],
        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
        amount=49,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        scenario=PaymentScenario.SUCCESS,
        source_type="demo_seed",
        source_id="demo-refund-states-partial-refund",
        source_label="Demo płatności z częściowym zwrotem",
        idempotency_key="demo-seed-refund-states-partial-refund",
        metadata={"demoSeed": True, "scenario": "partial-refund"},
    )
    if not demo_result.session.refunds.filter(status=PaymentRefundStatus.SUCCEEDED).exists():
        # create_refund_for_session only starts the refund PENDING
        # now, so the demo settles it explicitly to keep showing one fully
        # confirmed refund alongside the PENDING/FAILED rows below.
        settled_refund = create_refund_for_session(
            session=demo_result.session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=20,
            reason="Demo: częściowy zwrot po korekcie ceny.",
        )
        apply_refund_verdict(
            refund=settled_refund,
            verdict=PaymentRefundStatus.SUCCEEDED,
            source="demo_seed",
        )

    transaction = demo_result.session.transactions.first()
    for suffix, status, amount, reason in (
        ("PENDING", PaymentRefundStatus.PENDING, 5, "Demo zwrotu oczekującego na operatora."),
        ("FAILED", PaymentRefundStatus.FAILED, 5, "Demo zwrotu odrzuconego przez operatora."),
    ):
        PaymentRefund.objects.update_or_create(
            provider_reference=f"{demo_result.session.provider_reference}-REFUND-{suffix}",
            defaults={
                "checkout_session": demo_result.session,
                "order": getattr(demo_result.session, "order", None),
                "transaction": transaction,
                "seller_account": demo_result.session.seller_account,
                "provider": demo_result.session.provider,
                "status": status,
                "amount": amount,
                "platform_fee_amount": 0,
                "provider_fee_amount": 0,
                "seller_amount": amount,
                "currency": demo_result.session.currency,
                "reason": reason,
                "processed_at": timezone.now() if status == PaymentRefundStatus.FAILED else None,
                "metadata": {"demoSeed": True, "scenario": f"refund-{suffix.lower()}"},
            },
        )


def create_demo_checkout_statuses(*, users):
    scenarios = {
        "checkout-failed": (
            users["enrolled"],
            "theory-monthly",
            PaymentScenario.FAILURE,
            "Demo odrzuconego checkoutu teorii",
        ),
        "checkout-pending": (
            users["student"],
            "theory-monthly",
            PaymentScenario.PENDING,
            "Demo checkoutu oczekującego na webhook",
        ),
        "checkout-requires-action": (
            users["candidate"],
            "premium-monthly",
            PaymentScenario.REQUIRES_ACTION,
            "Demo checkoutu wymagającego potwierdzenia",
        ),
        "checkout-cancelled": (
            users["candidate"],
            "theory-14-days",
            PaymentScenario.CANCELLED,
            "Demo checkoutu anulowanego przez użytkownika",
        ),
        "checkout-expired": (
            users["student"],
            "theory-14-days",
            PaymentScenario.EXPIRED,
            "Demo checkoutu wygasłego przed płatnością",
        ),
    }
    results = {}
    for key, (user, price_code, scenario, label) in scenarios.items():
        results[key] = create_demo_price_checkout(
            user=user,
            price_code=price_code,
            scenario=scenario,
            label=label,
            key=key,
        )
    return results


def create_demo_billing_document_states(*, premium_session):
    invoice = issue_demo_billing_document_for_session(
        session=premium_session,
        document_type=PaymentBillingDocumentType.INVOICE,
        buyer_name=premium_session.user.get_full_name(),
        buyer_tax_id="5220000000",
        buyer_email=premium_session.user.email,
        metadata={"demoSeed": True, "scenario": "invoice-document"},
    )
    if invoice is not None:
        invoice.status = PaymentBillingDocumentStatus.CANCELLED
        invoice.metadata = {
            **(invoice.metadata or {}),
            "cancelledBy": "demo_seed",
            "cancellationReason": "Demo korekty danych nabywcy przed ponownym wystawieniem.",
        }
        invoice.save(update_fields=("status", "metadata", "updated_at"))


def create_demo_operational_payouts(*, now):
    seller_account = (
        PaymentSellerAccount.objects.filter(
            account_type=PaymentSellerAccountType.SCHOOL,
        )
        .order_by("display_name")
        .first()
    )
    if seller_account is None:
        return

    payout_specs = [
        {
            "status": PaymentPayoutStatus.DRAFT,
            "offset": 90,
            "payout_amount": 0,
            "notes": "Demo szkicu rozliczenia przed zamknięciem okresu.",
        },
        {
            "status": PaymentPayoutStatus.PENDING,
            "offset": 60,
            "payout_amount": 4200,
            "notes": "Demo wypłaty oczekującej na potwierdzenie operatora.",
            "scheduled_at": now + timedelta(days=2),
        },
        {
            "status": PaymentPayoutStatus.FAILED,
            "offset": 45,
            "payout_amount": 3100,
            "notes": "Demo wypłaty odrzuconej z powodu nieaktualnych danych rozliczeniowych.",
        },
        {
            "status": PaymentPayoutStatus.CANCELLED,
            "offset": 75,
            "payout_amount": 1800,
            "notes": "Demo anulowanego rozliczenia po ręcznej korekcie supportu.",
        },
    ]
    for spec in payout_specs:
        period_end = (now - timedelta(days=spec["offset"])).date()
        period_start = period_end - timedelta(days=29)
        reference = f"DEMO-{spec['status']}-{seller_account.source_id[:8]}"
        PaymentPayout.objects.update_or_create(
            seller_account=seller_account,
            period_start=period_start,
            period_end=period_end,
            payout_reference=reference,
            defaults={
                "status": spec["status"],
                "gross_amount": spec["payout_amount"] + 900,
                "platform_fee_amount": 300,
                "provider_fee_amount": 120,
                "seller_amount": spec["payout_amount"] + 600,
                "payout_amount": spec["payout_amount"],
                "currency": seller_account.currency,
                "scheduled_at": spec.get("scheduled_at"),
                "paid_at": None,
                "notes": spec["notes"],
                "metadata": {"demoSeed": True, "provider": PaymentProvider.DEMO},
            },
        )


def create_demo_payment_showcase(*, users, now):
    premium_result = create_demo_price_checkout(
        user=users["passed"],
        price_code="premium-yearly",
        scenario=PaymentScenario.SUCCESS,
        label="Demo Premium",
        key="premium-yearly-success",
    )
    refund_result = create_demo_price_checkout(
        user=users["candidate"],
        price_code="theory-monthly",
        scenario=PaymentScenario.SUCCESS,
        label="Demo zwrotu po reklamacji",
        key="complaint-refund-success",
    )
    checkout_results = create_demo_checkout_statuses(users=users)

    create_demo_billing_document_states(premium_session=premium_result.session)
    create_demo_payment_complaints(
        users=users,
        now=now,
        premium_session=premium_result.session,
        refund_session=refund_result.session,
        failed_session=checkout_results["checkout-failed"].session,
    )
    create_demo_subscription_states(users=users, now=now)
    create_demo_refund_states(users=users)
    create_demo_operational_payouts(now=now)

    grant_manual_entitlement(
        user=users["candidate"],
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Promocyjny dostęp do teorii",
        starts_at=now,
        expires_at=now + timedelta(days=7),
        granted_by=users["payments_staff"],
        reason="Demo grant do prezentacji ręcznie nadanego dostępu.",
        reference="DEMO-MANUAL-THEORY-7D",
        metadata={"demoSeed": True, "campaign": "manual-access-demo"},
    )

    # The persona named for studying theory at volume had no access at all, so
    # practice, mistakes and the category pages were a paywall for the one
    # account meant to show them full.
    grant_manual_entitlement(
        user=users["theory_heavy"],
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Dostęp do teorii dla intensywnej nauki",
        starts_at=now - timedelta(days=30),
        expires_at=now + timedelta(days=60),
        granted_by=users["payments_staff"],
        reason="Demo: konto pokazujące naukę teorii w pełnym zakresie.",
        reference="DEMO-MANUAL-THEORY-HEAVY",
        metadata={"demoSeed": True, "campaign": "theory-heavy-demo"},
    )
