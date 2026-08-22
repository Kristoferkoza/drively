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
                "priceCode": session.price.code if session.price_id else "",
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
    if not promotion.bonus_entitlement_code:
        mark_promotion_redemption_redeemed(redemption=redemption)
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
                "bonusEntitlementUuid": None,
                "bonusEntitlementCode": "",
            },
        )
        return None

    starts_at = session.completed_at or timezone.now()
    from ..entitlements import get_extended_expiry, grant_manual_entitlement

    # QA-CODE-001: extend from the furthest active grant of this same code
    # rather than always counting from now, or a bonus that lands on top of
    # an entitlement the learner already has erases the overlap instead of
    # adding to it.
    expires_at = get_extended_expiry(
        user=session.user,
        code=promotion.bonus_entitlement_code,
        now=starts_at,
        duration_days=promotion.bonus_duration_days,
    )

    entitlement = grant_manual_entitlement(
        user=session.user,
        code=promotion.bonus_entitlement_code,
        label=promotion.bonus_entitlement_label or promotion.name,
        product=promotion.bonus_product,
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
    mark_promotion_redemption_redeemed(
        redemption=redemption,
        bonus_entitlement=entitlement,
    )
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
            "bonusEntitlementUuid": str(entitlement.uuid),
            "bonusEntitlementCode": entitlement.code,
        },
    )
    return entitlement


def redeem_promotions_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    bonus_entitlements = []
    redemptions = session.promotion_redemptions.select_related(
        "promotion_code",
        "promotion_code__bonus_product",
    ).filter(status=PaymentPromotionRedemptionStatus.APPLIED)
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
    """Undo an earlier expiry's cancellation (QA-OPS-004).

    A late operator confirmation means the promotion really was used: the
    reservation made at checkout creation is legitimate again, so redemption
    resumes where expiry paused it rather than re-validating a code whose
    limit may have filled up in the meantime.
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
    if promotion is None or promotion.requires_purchase:
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny jako samodzielny grant.")
    if not promotion.bonus_entitlement_code:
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

    # QA-CODE-001: same overlap-preserving rule as the purchase-linked bonus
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
