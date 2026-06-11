import uuid
from dataclasses import dataclass
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .billing_documents import issue_demo_billing_document_for_session
from .catalog_sync import get_price_or_raise, get_product_or_raise
from .choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentScenario,
    PaymentTransactionStatus,
)
from .constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
    DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
    DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
)
from .consents import (
    normalize_checkout_consent_types,
    record_checkout_consents,
    validate_checkout_consents,
)
from .entitlements import grant_entitlements_for_session
from .events import build_provider_event_id, record_provider_event
from .exceptions import PaymentCheckoutError
from .fees import calculate_commission, calculate_provider_fee
from .models import (
    PaymentCheckoutSession,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentProviderEvent,
    PaymentSellerAccount,
    PaymentTransaction,
)
from .notifications import notify_checkout_terminal_status
from .orders import ensure_order_for_session
from .promotions import (
    calculate_promotion,
    cancel_promotion_redemptions_for_session,
    create_promotion_redemption_for_session,
)
from .seller_accounts import (
    ensure_driver_zone_material_seller_account,
    ensure_school_seller_account,
)


MANUAL_CHECKOUT_STATUS_EVENT_TYPES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentProviderEventType.CHECKOUT_FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentProviderEventType.CHECKOUT_CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentProviderEventType.CHECKOUT_EXPIRED,
}

MANUAL_CHECKOUT_TRANSACTION_STATUSES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentTransactionStatus.SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentTransactionStatus.FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentTransactionStatus.CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentTransactionStatus.EXPIRED,
}


@dataclass(frozen=True)
class CheckoutResult:
    session: PaymentCheckoutSession

    @property
    def succeeded(self) -> bool:
        return self.session.status == CheckoutSessionStatus.SUCCEEDED


def build_provider_reference() -> str:
    now = timezone.now().strftime("%Y%m%d%H%M%S")
    suffix = uuid.uuid4().hex[:8].upper()
    return f"DEMO-{now}-{suffix}"


def normalize_idempotency_key(value) -> str:
    return str(value or "").strip()[:120]


def ensure_idempotent_checkout_matches_request(
    *,
    session: PaymentCheckoutSession,
    product: PaymentProduct,
    price: PaymentPrice | None,
    promotion_code: PaymentPromotionCode | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
) -> None:
    price_id = price.id if price is not None else None
    promotion_code_id = promotion_code.id if promotion_code is not None else None
    if (
        session.product_id != product.id
        or session.price_id != price_id
        or session.promotion_code_id != promotion_code_id
        or session.amount != amount
        or session.currency != currency
        or session.source_type != source_type
        or session.source_id != source_id
    ):
        raise PaymentCheckoutError(
            "Klucz idempotencji został już użyty dla innej płatności."
        )


def normalize_payment_scenario(value) -> str:
    if value in (None, ""):
        return PaymentScenario.SUCCESS
    if value not in PaymentScenario.values:
        raise PaymentCheckoutError("Nieobsługiwany scenariusz płatności testowej.")
    return value


def create_checkout_session_for_price(
    *,
    user,
    price_code: str,
    scenario=PaymentScenario.SUCCESS,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    price = get_price_or_raise(price_code)
    return create_checkout_session(
        user=user,
        product=price.product,
        price=price,
        amount=price.amount,
        currency=price.currency,
        commission_rate=price.platform_commission_rate,
        scenario=scenario,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label or price.label,
        seller_account=seller_account,
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


def create_dynamic_checkout_session(
    *,
    user,
    product_code: str,
    amount: int,
    commission_rate: Decimal,
    scenario=PaymentScenario.SUCCESS,
    source_type: str,
    source_id: str,
    source_label: str,
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    product = get_product_or_raise(product_code)
    return create_checkout_session(
        user=user,
        product=product,
        price=None,
        amount=amount,
        currency="PLN",
        commission_rate=commission_rate,
        scenario=scenario,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        seller_account=seller_account,
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


@transaction.atomic
def create_checkout_session(
    *,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    commission_rate: Decimal,
    scenario=PaymentScenario.SUCCESS,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    scenario = normalize_payment_scenario(scenario)
    idempotency_key = normalize_idempotency_key(idempotency_key)
    existing_session = None
    if idempotency_key:
        existing_session = (
            PaymentCheckoutSession.objects.select_related(
                "product",
                "price",
                "seller_account",
            )
            .prefetch_related("transactions")
            .filter(user=user, idempotency_key=idempotency_key)
            .first()
        )

    promotion = calculate_promotion(
        raw_code=promotion_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=True,
        exclude_checkout_session=existing_session,
    )
    amount = promotion.final_amount
    if existing_session is not None:
        ensure_idempotent_checkout_matches_request(
            session=existing_session,
            product=product,
            price=price,
            promotion_code=promotion.promotion_code,
            amount=amount,
            currency=currency,
            source_type=source_type,
            source_id=source_id,
        )
        return CheckoutResult(session=existing_session)

    normalized_consents = normalize_checkout_consent_types(accepted_consents)
    if require_consents:
        normalized_consents = validate_checkout_consents(
            product=product,
            accepted_consents=normalized_consents,
        )

    commission = calculate_commission(
        amount=amount,
        product=product,
        commission_rate=commission_rate,
        source_type=source_type,
        source_id=source_id,
    )
    provider_fee = calculate_provider_fee(
        amount=amount,
        product=product,
        provider=PaymentProvider.DEMO,
        source_type=source_type,
        source_id=source_id,
    )
    provider_status = get_demo_provider_status_for_scenario(scenario)

    session = PaymentCheckoutSession.objects.create(
        user=user,
        product=product,
        price=price,
        provider=PaymentProvider.DEMO,
        provider_reference=build_provider_reference(),
        idempotency_key=idempotency_key,
        scenario=scenario,
        status=provider_status["checkout_status"],
        amount=amount,
        currency=currency,
        platform_fee_amount=commission.platform_fee_amount,
        provider_fee_amount=provider_fee.provider_fee_amount,
        seller_amount=commission.seller_amount,
        seller_account=seller_account,
        commission_policy=commission.policy,
        commission_policy_snapshot=commission.snapshot,
        provider_fee_policy=provider_fee.policy,
        provider_fee_policy_snapshot=provider_fee.snapshot,
        promotion_code=promotion.promotion_code,
        promotion_code_snapshot=promotion.snapshot,
        promotion_discount_amount=promotion.discount_amount,
        platform_commission_rate=commission.rate,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        failure_reason=provider_status["failure_reason"],
        completed_at=provider_status["completed_at"],
        expires_at=timezone.now() + timedelta(minutes=30),
        metadata={
            **(metadata or {}),
            "originalAmount": promotion.original_amount,
            "promotionDiscountAmount": promotion.discount_amount,
            "promotionCode": promotion.promotion_code.code if promotion.promotion_code else "",
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        event_id=build_provider_event_id(
            provider_reference=session.provider_reference,
            event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        ),
        checkout_session=session,
        payload={
            "status": session.status,
            "scenario": session.scenario,
            "amount": session.amount,
            "currency": session.currency,
            "idempotencyKey": session.idempotency_key,
            "acceptedConsents": sorted(normalized_consents),
            "commissionPolicyCode": session.commission_policy.code
            if session.commission_policy_id
            else "",
            "providerFeePolicyCode": session.provider_fee_policy.code
            if session.provider_fee_policy_id
            else "",
            "providerFeeAmount": session.provider_fee_amount,
            "promotionCode": session.promotion_code.code if session.promotion_code_id else "",
            "promotionDiscountAmount": session.promotion_discount_amount,
        },
    )
    record_checkout_consents(
        session=session,
        accepted_consents=normalized_consents,
        ip_address=consent_ip_address,
        user_agent=consent_user_agent,
    )
    create_promotion_redemption_for_session(session=session, promotion=promotion)
    ensure_order_for_session(session)
    create_transaction_for_session(session, provider_status=provider_status)

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or session.status,
        )
    notify_checkout_terminal_status(session)

    return CheckoutResult(session=session)


def get_demo_webhook_secret() -> str:
    configured_secret = getattr(settings, "PAYMENTS_DEMO_WEBHOOK_SECRET", "")
    if configured_secret:
        return str(configured_secret)
    if getattr(settings, "DEBUG", False):
        return "demo-webhook-secret"
    return ""


def verify_demo_webhook_signature(signature: str) -> bool:
    secret = get_demo_webhook_secret()
    return bool(secret) and signature == secret


def get_demo_webhook_status_for_event_type(event_type: str) -> dict:
    now = timezone.now()
    if event_type == PaymentProviderEventType.CHECKOUT_SUCCEEDED:
        return {
            "checkout_status": CheckoutSessionStatus.SUCCEEDED,
            "transaction_status": PaymentTransactionStatus.SUCCEEDED,
            "failure_reason": "",
            "completed_at": now,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_FAILED:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Operator odrzucił płatność po utworzeniu checkoutu.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Checkout został anulowany po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Checkout wygasł po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    raise PaymentCheckoutError("Nieobsługiwany typ zdarzenia demo operatora.")


def get_latest_transaction_for_session(
    session: PaymentCheckoutSession,
) -> PaymentTransaction | None:
    return session.transactions.order_by("-created_at").first()


def update_latest_transaction_for_webhook(
    *,
    session: PaymentCheckoutSession,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        payment_transaction = PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=provider_status["transaction_status"],
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=provider_status["failure_reason"],
            processed_at=provider_status["processed_at"],
            metadata={
                "source": "demo_webhook",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )
        return payment_transaction

    metadata = dict(payment_transaction.metadata or {})
    metadata["lastWebhookStatus"] = provider_status["transaction_status"]
    payment_transaction.status = provider_status["transaction_status"]
    payment_transaction.failure_reason = provider_status["failure_reason"]
    payment_transaction.processed_at = provider_status["processed_at"]
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


def is_terminal_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.SUCCEEDED,
        CheckoutSessionStatus.FAILED,
        CheckoutSessionStatus.CANCELLED,
        CheckoutSessionStatus.EXPIRED,
    )


def is_expirable_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.PENDING,
        CheckoutSessionStatus.REQUIRES_ACTION,
    )


def update_latest_transaction_for_expired_checkout(
    *,
    session: PaymentCheckoutSession,
    expired_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=PaymentTransactionStatus.EXPIRED,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=session.failure_reason,
            processed_at=expired_at,
            metadata={
                "source": "checkout_expiration",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )

    metadata = dict(payment_transaction.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    payment_transaction.status = PaymentTransactionStatus.EXPIRED
    payment_transaction.failure_reason = session.failure_reason
    payment_transaction.processed_at = expired_at
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


@transaction.atomic
def expire_checkout_session(
    *,
    session: PaymentCheckoutSession,
    expired_at=None,
    reason: str = "",
) -> PaymentCheckoutSession:
    expired_at = expired_at or timezone.now()
    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )

    if is_terminal_checkout_status(session.status):
        return session
    if not is_expirable_checkout_status(session.status):
        return session
    if session.expires_at and session.expires_at > expired_at:
        return session

    failure_reason = (
        reason.strip()[:255]
        or "Sesja checkoutu wygasła przed potwierdzeniem płatności."
    )
    metadata = dict(session.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    previous_status = session.status

    session.status = CheckoutSessionStatus.EXPIRED
    session.failure_reason = failure_reason
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_expired_checkout(
        session=session,
        expired_at=expired_at,
    )
    order = ensure_order_for_session(session)
    cancel_promotion_redemptions_for_session(
        session=session,
        reason=session.failure_reason,
    )
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_EXPIRED,
        event_id=f"{session.provider_reference}:CHECKOUT_EXPIRED:auto-expire",
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "expiredAt": expired_at.isoformat(),
            "expiresAt": session.expires_at.isoformat() if session.expires_at else None,
            "reason": session.failure_reason,
        },
    )
    notify_checkout_terminal_status(session)
    return session


def expire_stale_checkout_sessions(*, now=None, batch_size: int = 100) -> int:
    current_time = now or timezone.now()
    session_ids = list(
        PaymentCheckoutSession.objects.filter(
            status__in=(
                CheckoutSessionStatus.PENDING,
                CheckoutSessionStatus.REQUIRES_ACTION,
            ),
            expires_at__isnull=False,
            expires_at__lte=current_time,
        )
        .order_by("expires_at", "id")
        .values_list("id", flat=True)[:batch_size]
    )

    expired_count = 0
    for session_id in session_ids:
        session = PaymentCheckoutSession.objects.get(pk=session_id)
        previous_status = session.status
        expire_checkout_session(session=session, expired_at=current_time)
        session.refresh_from_db()
        if previous_status != session.status and session.status == CheckoutSessionStatus.EXPIRED:
            expired_count += 1
    return expired_count


@transaction.atomic
def process_demo_checkout_webhook_event(
    *,
    event_id: str,
    event_type: str,
    provider_reference: str,
    payload: dict | None = None,
) -> PaymentProviderEvent:
    normalized_event_id = str(event_id or "").strip()[:160]
    normalized_provider_reference = str(provider_reference or "").strip()
    if not normalized_event_id:
        raise PaymentCheckoutError("Brakuje identyfikatora zdarzenia operatora.")
    if not normalized_provider_reference:
        raise PaymentCheckoutError("Brakuje identyfikatora checkoutu operatora.")

    existing_event = PaymentProviderEvent.objects.filter(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
    ).first()
    if existing_event and existing_event.status == PaymentProviderEventStatus.PROCESSED:
        return existing_event

    try:
        session = PaymentCheckoutSession.objects.select_related(
            "product",
            "price",
            "seller_account",
        ).get(
            provider=PaymentProvider.DEMO,
            provider_reference=normalized_provider_reference,
        )
    except PaymentCheckoutSession.DoesNotExist as exc:
        raise PaymentCheckoutError("Checkout operatora nie istnieje.") from exc

    provider_status = get_demo_webhook_status_for_event_type(event_type)
    event_payload = {
        "providerReference": normalized_provider_reference,
        "targetCheckoutStatus": provider_status["checkout_status"],
        **(payload or {}),
    }
    event, _created = PaymentProviderEvent.objects.update_or_create(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
        defaults={
            "event_type": event_type,
            "status": PaymentProviderEventStatus.PENDING,
            "checkout_session": session,
            "transaction": None,
            "refund": None,
            "processed_at": None,
            "payload": event_payload,
            "error": "",
        },
    )

    if is_terminal_checkout_status(session.status):
        if session.status == provider_status["checkout_status"]:
            event.status = PaymentProviderEventStatus.PROCESSED
            event.processed_at = timezone.now()
            event.error = ""
        else:
            event.status = PaymentProviderEventStatus.SKIPPED
            event.error = "Checkout ma już inny terminalny status."
        event.save(update_fields=("status", "processed_at", "error", "updated_at"))
        return event

    session.status = provider_status["checkout_status"]
    session.failure_reason = provider_status["failure_reason"]
    session.completed_at = provider_status["completed_at"]
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "updated_at",
        )
    )
    payment_transaction = update_latest_transaction_for_webhook(
        session=session,
        provider_status=provider_status,
    )
    ensure_order_for_session(session)

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or session.status,
        )
    notify_checkout_terminal_status(session)

    event.transaction = payment_transaction
    event.status = PaymentProviderEventStatus.PROCESSED
    event.processed_at = timezone.now()
    event.error = ""
    event.save(
        update_fields=(
            "transaction",
            "status",
            "processed_at",
            "error",
            "updated_at",
        )
    )
    return event


def get_manual_checkout_failure_reason(*, target_status: str, reason: str) -> str:
    if target_status == CheckoutSessionStatus.SUCCEEDED:
        return ""
    return reason.strip()[:255]


def update_latest_transaction_for_manual_checkout_resolution(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
    processed_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    transaction_status = MANUAL_CHECKOUT_TRANSACTION_STATUSES[target_status]
    failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=reason,
    )
    metadata = {
        "source": "manual_admin_resolution",
        "targetCheckoutStatus": target_status,
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
        "resolvedAt": processed_at.isoformat(),
        "reason": reason.strip(),
    }

    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=PaymentProvider.MANUAL,
            provider_reference=f"MANUAL-{session.uuid}-TXN",
            status=transaction_status,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=failure_reason,
            processed_at=processed_at,
            metadata=metadata,
        )

    metadata = {**dict(payment_transaction.metadata or {}), **metadata}
    payment_transaction.status = transaction_status
    payment_transaction.failure_reason = failure_reason
    payment_transaction.processed_at = processed_at
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


@transaction.atomic
def manually_resolve_checkout_session(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
) -> PaymentCheckoutSession:
    normalized_reason = reason.strip()
    if target_status not in MANUAL_CHECKOUT_STATUS_EVENT_TYPES:
        raise PaymentCheckoutError("Nieobsługiwany docelowy status checkoutu.")
    if len(normalized_reason) < 5:
        raise PaymentCheckoutError("Podaj powód ręcznej zmiany statusu płatności.")

    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )
    if is_terminal_checkout_status(session.status):
        raise PaymentCheckoutError("Checkout ma już status końcowy.")

    resolved_at = timezone.now()
    previous_status = session.status
    metadata = dict(session.metadata or {})
    metadata["manualResolution"] = {
        "previousStatus": previous_status,
        "targetStatus": target_status,
        "reason": normalized_reason,
        "resolvedAt": resolved_at.isoformat(),
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
    }

    session.status = target_status
    session.failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=normalized_reason,
    )
    session.completed_at = resolved_at if target_status == CheckoutSessionStatus.SUCCEEDED else None
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_manual_checkout_resolution(
        session=session,
        target_status=target_status,
        reason=normalized_reason,
        actor=actor,
        processed_at=resolved_at,
    )
    order = ensure_order_for_session(session)

    if target_status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    else:
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or normalized_reason,
        )

    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status],
        event_id=(
            f"MANUAL:{session.uuid}:{MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status]}:"
            f"{uuid.uuid4().hex[:12]}"
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "reason": normalized_reason,
            "resolvedAt": resolved_at.isoformat(),
            "resolvedById": actor.id,
            "resolvedByEmail": actor.email,
        },
    )
    notify_checkout_terminal_status(session)
    return session


def get_demo_provider_status_for_scenario(scenario: str) -> dict:
    now = timezone.now()
    if scenario == PaymentScenario.FAILURE:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Płatność testowa została odrzucona.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.PENDING:
        return {
            "checkout_status": CheckoutSessionStatus.PENDING,
            "transaction_status": PaymentTransactionStatus.CREATED,
            "failure_reason": "",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.REQUIRES_ACTION:
        return {
            "checkout_status": CheckoutSessionStatus.REQUIRES_ACTION,
            "transaction_status": PaymentTransactionStatus.REQUIRES_ACTION,
            "failure_reason": "Operator wymaga dodatkowego potwierdzenia płatności.",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Checkout został anulowany przed opłaceniem.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Sesja checkoutu wygasła przed opłaceniem.",
            "completed_at": None,
            "processed_at": now,
        }

    return {
        "checkout_status": CheckoutSessionStatus.SUCCEEDED,
        "transaction_status": PaymentTransactionStatus.SUCCEEDED,
        "failure_reason": "",
        "completed_at": now,
        "processed_at": now,
    }


def create_transaction_for_session(
    session: PaymentCheckoutSession,
    *,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = PaymentTransaction.objects.create(
        checkout_session=session,
        provider=session.provider,
        provider_reference=f"{session.provider_reference}-TXN-1",
        status=provider_status["transaction_status"],
        amount=session.amount,
        provider_fee_amount=session.provider_fee_amount,
        currency=session.currency,
        failure_reason=provider_status["failure_reason"],
        processed_at=provider_status["processed_at"],
        metadata={
            "scenario": session.scenario,
            "sourceType": session.source_type,
            "sourceId": session.source_id,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        event_id=build_provider_event_id(
            provider_reference=payment_transaction.provider_reference,
            event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "status": payment_transaction.status,
            "amount": payment_transaction.amount,
            "providerFeeAmount": payment_transaction.provider_fee_amount,
            "currency": payment_transaction.currency,
            "failureReason": payment_transaction.failure_reason,
        },
    )
    return payment_transaction


@transaction.atomic


def create_course_enrollment_checkout(
    *,
    user,
    course_offer,
    amount: int,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
) -> CheckoutResult:
    return create_dynamic_checkout_session(
        user=user,
        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
        amount=amount,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        scenario=scenario,
        source_type="course_enrollment",
        source_id=str(course_offer.uuid),
        source_label=course_offer.display_name,
        seller_account=ensure_school_seller_account(course_offer.school),
        metadata={
            "schoolUuid": str(course_offer.school.uuid),
            "courseOfferUuid": str(course_offer.uuid),
            "commissionPolicyHint": "course-enrollment-default",
        },
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
    )


def create_driver_zone_material_checkout(
    *,
    user,
    post,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    if not post.price_amount:
        raise PaymentCheckoutError("Materiał nie ma ceny płatności przez Drively.")

    return create_dynamic_checkout_session(
        user=user,
        product_code=DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
        amount=int(post.price_amount),
        commission_rate=DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
        scenario=scenario,
        source_type="driver_zone_material",
        source_id=str(post.uuid),
        source_label=post.title,
        seller_account=ensure_driver_zone_material_seller_account(post),
        metadata={"postUuid": str(post.uuid), "authorName": post.author_name},
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )
