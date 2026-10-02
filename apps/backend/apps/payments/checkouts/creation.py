import logging
from dataclasses import replace
from datetime import timedelta
from decimal import Decimal
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from apps.common.brand import EVENTS_LOGGER
from apps.common.observability import log_event

from ..billing_documents import issue_demo_billing_document_for_session
from ..catalog_sync import get_price_or_raise, get_product_or_raise
from ..choices import (
    CheckoutSessionStatus,
    PaymentProviderEventType,
    PaymentScenario,
)
from ..consents import (
    normalize_checkout_consent_types,
    record_checkout_consents,
    validate_checkout_consents,
)
from ..demo_provider import create_transaction_for_session
from ..entitlements import grant_entitlements_for_session
from ..events import build_provider_event_id, record_provider_event
from ..fees import calculate_commission, calculate_provider_fee
from ..models import (
    PaymentCheckoutSession,
    PaymentPrice,
    PaymentProduct,
    PaymentSellerAccount,
)
from ..notifications import notify_checkout_terminal_status
from ..orders import ensure_order_for_session
from ..promotions import (
    calculate_promotion,
    cancel_promotion_redemptions_for_session,
    create_promotion_redemption_for_session,
)
from ..providers import CheckoutIntent, get_active_provider_adapter
from ..statuses import is_terminal_checkout_status
from .references import (
    build_checkout_return_url,
    build_checkout_status_url,
    build_provider_reference,
)
from .types import CheckoutResult
from .validation import (
    ensure_idempotent_checkout_matches_request,
    normalize_idempotency_key,
    normalize_payment_scenario,
)

logger = logging.getLogger(EVENTS_LOGGER)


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
        amount=promotion.original_amount,
        product=product,
        commission_rate=commission_rate,
        source_type=source_type,
        source_id=source_id,
    )
    if promotion.discount_amount:
        # The commission base stays the offer price, so our own promo code costs
        # us the commission before it touches the seller's payout: only a larger
        # discount spills over, and never below what was collected.
        platform_fee_amount = max(0, commission.platform_fee_amount - promotion.discount_amount)
        commission = replace(
            commission,
            platform_fee_amount=platform_fee_amount,
            seller_amount=amount - platform_fee_amount,
        )
    provider = get_active_provider_adapter()
    provider_fee = calculate_provider_fee(
        amount=amount,
        product=product,
        provider=provider.code,
        source_type=source_type,
        source_id=source_id,
    )
    # Both identifiers are ours and are minted before the operator is asked: a
    # real one has to be told what to call this payment when it reports back, and
    # where to send the payer once it is done.
    provider_reference = build_provider_reference(provider.code)
    session_uuid = uuid4()
    provider_status = provider.register_checkout(
        CheckoutIntent(
            provider_reference=provider_reference,
            amount=amount,
            currency=currency,
            source_type=source_type,
            source_id=source_id,
            source_label=source_label,
            scenario=scenario,
            payer_email=getattr(user, "email", "") or "",
            return_url=build_checkout_return_url(session_uuid),
            status_url=build_checkout_status_url(provider.code),
        )
    )

    session = PaymentCheckoutSession.objects.create(
        uuid=session_uuid,
        user=user,
        product=product,
        price=price,
        provider=provider.code,
        provider_reference=provider_reference,
        provider_checkout_url=provider_status.get("checkout_url", ""),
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
        product_type=product.product_type,
        access_mode=product.access_mode,
        access_duration_days=price.duration_days if price else None,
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
            "commissionPolicyCode": (
                session.commission_policy.code if session.commission_policy else ""
            ),
            "providerFeePolicyCode": (
                session.provider_fee_policy.code if session.provider_fee_policy else ""
            ),
            "providerFeeAmount": session.provider_fee_amount,
            "promotionCode": session.promotion_code.code if session.promotion_code else "",
            "promotionDiscountAmount": session.promotion_discount_amount,
        },
    )
    log_event(
        logger,
        "checkout.created",
        provider=session.provider,
        status=session.status,
        amount=session.amount,
        currency=session.currency,
        source_type=session.source_type,
        provider_reference=session.provider_reference,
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
