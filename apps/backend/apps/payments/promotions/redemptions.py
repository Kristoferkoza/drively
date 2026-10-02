from django.db import models, transaction
from django.utils import timezone

from ..choices import (
    PaymentEntitlementGrantSource,
    PaymentPromotionRedemptionStatus,
    PaymentProvider,
    PaymentProviderEventType,
)
from ..events import record_provider_event
from ..exceptions import PaymentCheckoutError
from ..models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from ..selectors.catalog import get_product_by_code
from .payloads import PromotionCalculation
from .validation import get_promotion_code_or_none, validate_promotion_code_usage


def create_promotion_redemption_for_session(
    *,
    session: PaymentCheckoutSession,
    promotion: PromotionCalculation,
) -> PaymentPromotionRedemption | None:
    if promotion.promotion_code is None:
        return None

    redemption, _created = PaymentPromotionRedemption.objects.update_or_create(
        promotion_code=promotion.promotion_code,
        checkout_session=session,
        defaults={
            "user": session.user,
            "status": PaymentPromotionRedemptionStatus.APPLIED,
            "original_amount": promotion.original_amount,
            "discount_amount": promotion.discount_amount,
            "final_amount": promotion.final_amount,
            "currency": session.currency,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "metadata": {
                "checkoutSessionUuid": str(session.uuid),
                "providerReference": session.provider_reference,
                "priceCode": session.price.code if session.price else "",
                "productCode": session.product.code,
                "promotionSnapshot": promotion.snapshot,
            },
        },
    )
    return redemption


def mark_promotion_redemption_redeemed(
    *,
    redemption: PaymentPromotionRedemption,
    bonus_entitlement: PaymentEntitlement | None = None,
) -> None:
    if redemption.status == PaymentPromotionRedemptionStatus.REDEEMED:
        return

    now = timezone.now()
    redemption.status = PaymentPromotionRedemptionStatus.REDEEMED
    redemption.redeemed_at = now
    if bonus_entitlement is not None:
        redemption.bonus_entitlement = bonus_entitlement
    redemption.save(
        update_fields=(
            "status",
            "redeemed_at",
            "bonus_entitlement",
            "updated_at",
        )
    )
    PaymentPromotionCode.objects.filter(pk=redemption.promotion_code_id).update(
        redeemed_count=models.F("redeemed_count") + 1,
        updated_at=now,
    )


def grant_promotion_bonus_for_redemption(
    *,
    redemption: PaymentPromotionRedemption,
    session: PaymentCheckoutSession,
) -> PaymentEntitlement | None:
    promotion = redemption.promotion_code
    # The bonus the buyer saw at checkout: the operator may edit the code's bonus before the webhook.
    bought = session.promotion_code_snapshot
    bonus_code = bought.get("bonusEntitlementCode", "")
    if not bonus_code:
        _mark_session_redemption_redeemed(redemption=redemption, session=session)
        return None

    starts_at = session.completed_at or timezone.now()
    from ..entitlements import get_extended_expiry, grant_manual_entitlement

    # Extend from the furthest active grant of this code rather than from now,
    # or a bonus lands on an entitlement the learner has and erases the overlap.
    expires_at = get_extended_expiry(
        user=session.user,
        code=bonus_code,
        now=starts_at,
        duration_days=bought.get("bonusDurationDays"),
    )
    bonus_product_code = bought.get("bonusProductCode", "")

    entitlement = grant_manual_entitlement(
        user=session.user,
        code=bonus_code,
        label=bought.get("bonusEntitlementLabel") or bought.get("name") or promotion.name,
        product=get_product_by_code(bonus_product_code) if bonus_product_code else None,
        starts_at=starts_at,
        expires_at=expires_at,
        reason=f"Bonus z kodu promocyjnego {promotion.code}",
        reference=promotion.code,
        metadata={
            "promotionCode": promotion.code,
            "checkoutSessionUuid": str(session.uuid),
            "promotionRedemptionUuid": str(redemption.uuid),
        },
        grant_source=PaymentEntitlementGrantSource.PROMOTION,
    )
    _mark_session_redemption_redeemed(
        redemption=redemption, session=session, bonus_entitlement=entitlement
    )
    return entitlement


def _mark_session_redemption_redeemed(
    *,
    redemption: PaymentPromotionRedemption,
    session: PaymentCheckoutSession,
    bonus_entitlement: PaymentEntitlement | None = None,
) -> None:
    """Close a checkout's redemption and record the one event that says so, bonus or not."""
    mark_promotion_redemption_redeemed(redemption=redemption, bonus_entitlement=bonus_entitlement)
    promotion = redemption.promotion_code
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
        event_id=f"PROMO:{promotion.code}:{redemption.uuid}:REDEEMED",
        checkout_session=session,
        payload={
            "promotionCode": promotion.code,
            "redemptionUuid": str(redemption.uuid),
            "checkoutSessionUuid": str(session.uuid),
            "discountAmount": redemption.discount_amount,
            "bonusEntitlementUuid": str(bonus_entitlement.uuid) if bonus_entitlement else None,
            "bonusEntitlementCode": bonus_entitlement.code if bonus_entitlement else "",
        },
    )


def redeem_promotions_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    bonus_entitlements = []
    redemptions = session.promotion_redemptions.select_related("promotion_code").filter(
        status=PaymentPromotionRedemptionStatus.APPLIED
    )
    for redemption in redemptions:
        bonus_entitlement = grant_promotion_bonus_for_redemption(
            redemption=redemption,
            session=session,
        )
        if bonus_entitlement is not None:
            bonus_entitlements.append(bonus_entitlement)
    return bonus_entitlements


def cancel_promotion_redemptions_for_session(
    *,
    session: PaymentCheckoutSession,
    reason: str = "",
) -> None:
    now = timezone.now()
    for redemption in session.promotion_redemptions.filter(
        status=PaymentPromotionRedemptionStatus.APPLIED,
    ):
        metadata = dict(redemption.metadata or {})
        metadata["cancelledAt"] = now.isoformat()
        metadata["cancelledReason"] = reason
        redemption.status = PaymentPromotionRedemptionStatus.CANCELLED
        redemption.metadata = metadata
        redemption.save(update_fields=("status", "metadata", "updated_at"))


def reinstate_promotion_redemptions_for_session(session: PaymentCheckoutSession) -> None:
    """Undo an earlier expiry's cancellation.

    A late confirmation means the promotion really was used, so redemption resumes where expiry paused it rather than re-validating a code whose limit may since have filled.
    """
    for redemption in session.promotion_redemptions.filter(
        status=PaymentPromotionRedemptionStatus.CANCELLED,
    ):
        metadata = dict(redemption.metadata or {})
        metadata.pop("cancelledAt", None)
        metadata.pop("cancelledReason", None)
        redemption.status = PaymentPromotionRedemptionStatus.APPLIED
        redemption.metadata = metadata
        redemption.save(update_fields=("status", "metadata", "updated_at"))


@transaction.atomic
def redeem_standalone_promotion_code(
    *,
    user,
    raw_code: str,
) -> PaymentPromotionRedemption:
    promotion = get_promotion_code_or_none(raw_code)
    if promotion is None:
        raise PaymentCheckoutError(
            "Nie znamy takiego kodu. Sprawdź pisownię.", code="promotion_code_unknown"
        )
    if promotion.requires_purchase or not promotion.bonus_entitlement_code:
        raise PaymentCheckoutError("Kod promocyjny nie nadaje samodzielnego dostępu.")

    product = promotion.bonus_product or promotion.applies_to_product
    validate_promotion_code_usage(
        promotion_code=promotion,
        user=user,
        product=product or PaymentProduct.objects.filter(is_active=True).first(),
        price=None,
        amount=0,
        currency=promotion.currency,
        source_type="",
        source_id="",
        requires_purchase=False,
    )

    now = timezone.now()
    from ..entitlements import get_extended_expiry

    # same overlap-preserving rule as the purchase-linked bonus
    # above, so a standalone code redeemed on top of an active grant extends
    # it instead of erasing the overlap.
    expires_at = get_extended_expiry(
        user=user,
        code=promotion.bonus_entitlement_code,
        now=now,
        duration_days=promotion.bonus_duration_days,
    )
    redemption = PaymentPromotionRedemption.objects.create(
        promotion_code=promotion,
        user=user,
        status=PaymentPromotionRedemptionStatus.APPLIED,
        original_amount=0,
        discount_amount=0,
        final_amount=0,
        currency=promotion.currency,
        metadata={"standaloneGrant": True, "promotionCode": promotion.code},
    )
    from ..entitlements import grant_manual_entitlement

    entitlement = grant_manual_entitlement(
        user=user,
        code=promotion.bonus_entitlement_code,
        label=promotion.bonus_entitlement_label or promotion.name,
        product=promotion.bonus_product,
        starts_at=now,
        expires_at=expires_at,
        reason=f"Samodzielny kod promocyjny {promotion.code}",
        reference=promotion.code,
        metadata={
            "promotionCode": promotion.code,
            "promotionRedemptionUuid": str(redemption.uuid),
            "standaloneGrant": True,
        },
        grant_source=PaymentEntitlementGrantSource.PROMOTION,
    )
    mark_promotion_redemption_redeemed(
        redemption=redemption,
        bonus_entitlement=entitlement,
    )
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
        event_id=f"PROMO:{promotion.code}:{redemption.uuid}:STANDALONE",
        payload={
            "promotionCode": promotion.code,
            "redemptionUuid": str(redemption.uuid),
            "bonusEntitlementUuid": str(entitlement.uuid),
            "bonusEntitlementCode": entitlement.code,
            "standaloneGrant": True,
        },
    )
    return redemption
