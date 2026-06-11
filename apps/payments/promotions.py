from dataclasses import dataclass
from datetime import timedelta

from django.db import models, transaction
from django.utils import timezone

from .catalog_sync import get_price_or_raise, get_product_or_raise
from .choices import (
    PaymentEntitlementGrantSource,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProvider,
    PaymentProviderEventType,
)
from .events import record_provider_event
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from .money import calculate_percentage_discount


@dataclass(frozen=True)
class PromotionCalculation:
    promotion_code: PaymentPromotionCode | None
    original_amount: int
    discount_amount: int
    final_amount: int

    @property
    def snapshot(self) -> dict:
        promotion = self.promotion_code
        if promotion is None:
            return {
                "code": "",
                "name": "",
                "discountType": PaymentPromotionDiscountType.NONE,
                "discountPercent": "0.00",
                "discountAmount": 0,
                "bonusEntitlementCode": "",
                "bonusEntitlementLabel": "",
                "bonusDurationDays": None,
                "requiresPurchase": True,
                "restrictions": build_promotion_restrictions_payload(None),
            }
        return {
            "code": promotion.code,
            "name": promotion.name,
            "discountType": promotion.discount_type,
            "discountPercent": str(promotion.discount_percent),
            "discountAmount": promotion.discount_amount,
            "bonusEntitlementCode": promotion.bonus_entitlement_code,
            "bonusEntitlementLabel": promotion.bonus_entitlement_label,
            "bonusDurationDays": promotion.bonus_duration_days,
            "requiresPurchase": promotion.requires_purchase,
            "restrictions": build_promotion_restrictions_payload(promotion),
        }


@dataclass(frozen=True)
class PromotionPreview:
    promotion: PromotionCalculation
    product: PaymentProduct | None
    price: PaymentPrice | None
    currency: str
    source_type: str = ""
    source_id: str = ""
    source_label: str = ""

    @property
    def payload(self) -> dict:
        snapshot = self.promotion.snapshot
        return {
            "code": snapshot["code"],
            "name": snapshot["name"],
            "discountType": snapshot["discountType"],
            "discountPercent": snapshot["discountPercent"],
            "configuredDiscountAmount": snapshot["discountAmount"],
            "originalAmount": self.promotion.original_amount,
            "discountAmount": self.promotion.discount_amount,
            "finalAmount": self.promotion.final_amount,
            "currency": self.currency,
            "requiresPurchase": snapshot["requiresPurchase"],
            "bonusEntitlementCode": snapshot["bonusEntitlementCode"],
            "bonusEntitlementLabel": snapshot["bonusEntitlementLabel"],
            "bonusDurationDays": snapshot["bonusDurationDays"],
            "productCode": self.product.code if self.product is not None else "",
            "productName": self.product.name if self.product is not None else "",
            "productType": self.product.product_type if self.product is not None else "",
            "priceCode": self.price.code if self.price is not None else "",
            "priceLabel": self.price.label if self.price is not None else "",
            "sourceType": self.source_type,
            "sourceId": self.source_id,
            "sourceLabel": self.source_label,
            "restrictions": snapshot["restrictions"],
        }


def normalize_promotion_code(value) -> str:
    return str(value or "").strip().upper()[:40]


def promotion_code_matches_checkout(
    *,
    promotion_code: PaymentPromotionCode,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    requires_purchase: bool,
    at=None,
) -> bool:
    current_time = at or timezone.now()
    if not promotion_code.is_active:
        return False
    if promotion_code.starts_at > current_time:
        return False
    if promotion_code.ends_at and promotion_code.ends_at <= current_time:
        return False
    if promotion_code.requires_purchase != requires_purchase:
        return False
    if promotion_code.currency != currency:
        return False
    if promotion_code.minimum_amount and amount < promotion_code.minimum_amount:
        return False
    if promotion_code.applies_to_product_type and (
        promotion_code.applies_to_product_type != product.product_type
    ):
        return False
    if promotion_code.applies_to_product_id and promotion_code.applies_to_product_id != product.id:
        return False
    if price is not None and promotion_code.applies_to_price_id and (
        promotion_code.applies_to_price_id != price.id
    ):
        return False
    if price is None and promotion_code.applies_to_price_id:
        return False
    if promotion_code.source_type and promotion_code.source_type != source_type:
        return False
    if promotion_code.source_id and promotion_code.source_id != source_id:
        return False
    return True


def get_promotion_code_or_none(raw_code: str) -> PaymentPromotionCode | None:
    normalized_code = normalize_promotion_code(raw_code)
    if not normalized_code:
        return None
    return PaymentPromotionCode.objects.filter(code=normalized_code).first()


def count_reserved_promotion_redemptions(
    *,
    promotion_code: PaymentPromotionCode,
    user=None,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> int:
    queryset = PaymentPromotionRedemption.objects.filter(
        promotion_code=promotion_code,
        status__in=(
            PaymentPromotionRedemptionStatus.APPLIED,
            PaymentPromotionRedemptionStatus.REDEEMED,
        ),
    )
    if user is not None:
        queryset = queryset.filter(user=user)
    if exclude_checkout_session is not None:
        queryset = queryset.exclude(checkout_session=exclude_checkout_session)
    return queryset.count()


def build_promotion_restrictions_payload(
    promotion_code: PaymentPromotionCode | None,
) -> dict:
    if promotion_code is None:
        return {
            "minimumAmount": 0,
            "startsAt": None,
            "endsAt": None,
            "maxRedemptions": None,
            "maxRedemptionsPerUser": 0,
            "appliesToProductType": "",
            "appliesToProductCode": "",
            "appliesToProductName": "",
            "appliesToPriceCode": "",
            "appliesToPriceLabel": "",
            "sourceType": "",
            "sourceId": "",
        }

    return {
        "minimumAmount": promotion_code.minimum_amount,
        "startsAt": promotion_code.starts_at.isoformat()
        if promotion_code.starts_at
        else None,
        "endsAt": promotion_code.ends_at.isoformat() if promotion_code.ends_at else None,
        "maxRedemptions": promotion_code.max_redemptions,
        "maxRedemptionsPerUser": promotion_code.max_redemptions_per_user,
        "appliesToProductType": promotion_code.applies_to_product_type,
        "appliesToProductCode": promotion_code.applies_to_product.code
        if promotion_code.applies_to_product_id
        else "",
        "appliesToProductName": promotion_code.applies_to_product.name
        if promotion_code.applies_to_product_id
        else "",
        "appliesToPriceCode": promotion_code.applies_to_price.code
        if promotion_code.applies_to_price_id
        else "",
        "appliesToPriceLabel": promotion_code.applies_to_price.label
        if promotion_code.applies_to_price_id
        else "",
        "sourceType": promotion_code.source_type,
        "sourceId": promotion_code.source_id,
    }


def validate_promotion_code_usage(
    *,
    promotion_code: PaymentPromotionCode,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    requires_purchase: bool,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> None:
    if not promotion_code_matches_checkout(
        promotion_code=promotion_code,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
    ):
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny dla tej płatności.")

    if promotion_code.max_redemptions is not None:
        reserved_redemptions = count_reserved_promotion_redemptions(
            promotion_code=promotion_code,
            exclude_checkout_session=exclude_checkout_session,
        )
        if reserved_redemptions >= promotion_code.max_redemptions:
            raise PaymentCheckoutError("Limit wykorzystań kodu promocyjnego został wyczerpany.")

    if promotion_code.max_redemptions_per_user:
        user_redemptions = count_reserved_promotion_redemptions(
            promotion_code=promotion_code,
            user=user,
            exclude_checkout_session=exclude_checkout_session,
        )
        if user_redemptions >= promotion_code.max_redemptions_per_user:
            raise PaymentCheckoutError(
                "Kod promocyjny został już wykorzystany przez tego użytkownika."
            )


def calculate_promotion(
    *,
    raw_code: str,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str = "",
    source_id: str = "",
    requires_purchase: bool = True,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> PromotionCalculation:
    promotion_code = get_promotion_code_or_none(raw_code)
    if promotion_code is None:
        if normalize_promotion_code(raw_code):
            raise PaymentCheckoutError("Kod promocyjny nie istnieje albo jest nieaktywny.")
        return PromotionCalculation(
            promotion_code=None,
            original_amount=amount,
            discount_amount=0,
            final_amount=amount,
        )

    validate_promotion_code_usage(
        promotion_code=promotion_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
        exclude_checkout_session=exclude_checkout_session,
    )

    if promotion_code.discount_type == PaymentPromotionDiscountType.PERCENTAGE:
        discount_amount = calculate_percentage_discount(
            amount,
            promotion_code.discount_percent,
        )
    elif promotion_code.discount_type == PaymentPromotionDiscountType.FIXED_AMOUNT:
        discount_amount = promotion_code.discount_amount
    else:
        discount_amount = 0

    discount_amount = min(max(0, discount_amount), amount)
    return PromotionCalculation(
        promotion_code=promotion_code,
        original_amount=amount,
        discount_amount=discount_amount,
        final_amount=amount - discount_amount,
    )


def build_promotion_preview(
    *,
    user,
    raw_code: str,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    requires_purchase: bool = True,
) -> PromotionPreview:
    promotion = calculate_promotion(
        raw_code=raw_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
    )
    if promotion.promotion_code is None:
        raise PaymentCheckoutError("Podaj kod promocyjny do sprawdzenia.")

    return PromotionPreview(
        promotion=promotion,
        product=product,
        price=price,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
    )


def preview_promotion_code_for_price(
    *,
    user,
    raw_code: str,
    price_code: str,
) -> PromotionPreview:
    price = get_price_or_raise(price_code)
    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=price.product,
        price=price,
        amount=price.amount,
        currency=price.currency,
        source_label=price.label,
        requires_purchase=True,
    )


def preview_promotion_code_for_dynamic_checkout(
    *,
    user,
    raw_code: str,
    product_code: str,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    source_label: str,
) -> PromotionPreview:
    product = get_product_or_raise(product_code)
    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=product,
        price=None,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        requires_purchase=True,
    )


def preview_standalone_promotion_code(
    *,
    user,
    raw_code: str,
) -> PromotionPreview:
    promotion_code = get_promotion_code_or_none(raw_code)
    if promotion_code is None or promotion_code.requires_purchase:
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny jako samodzielny grant.")
    if not promotion_code.bonus_entitlement_code:
        raise PaymentCheckoutError("Kod promocyjny nie nadaje samodzielnego dostępu.")

    product = promotion_code.bonus_product or promotion_code.applies_to_product
    fallback_product = product or PaymentProduct.objects.filter(is_active=True).first()
    if fallback_product is None:
        raise PaymentCheckoutError("Katalog produktów płatniczych nie jest gotowy.")

    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=fallback_product,
        price=None,
        amount=0,
        currency=promotion_code.currency,
        requires_purchase=False,
    )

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
    expires_at = (
        starts_at + timedelta(days=promotion.bonus_duration_days)
        if promotion.bonus_duration_days
        else None
    )
    from .entitlements import grant_manual_entitlement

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
    expires_at = (
        now + timedelta(days=promotion.bonus_duration_days)
        if promotion.bonus_duration_days
        else None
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
    from .entitlements import grant_manual_entitlement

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
