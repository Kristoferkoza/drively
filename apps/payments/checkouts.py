import uuid
from dataclasses import dataclass
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from .billing_documents import issue_demo_billing_document_for_session
from .catalog_sync import get_price_or_raise, get_product_or_raise
from .choices import (
    CheckoutSessionStatus,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentScenario,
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
from .demo_provider import (
    create_transaction_for_session,
    get_demo_provider_status_for_scenario,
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
    PaymentSellerAccount,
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
from .statuses import is_terminal_checkout_status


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
