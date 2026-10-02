from dataclasses import dataclass

from ..choices import PaymentPromotionDiscountType
from ..models import PaymentPrice, PaymentProduct, PaymentPromotionCode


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
        "startsAt": promotion_code.starts_at.isoformat() if promotion_code.starts_at else None,
        "endsAt": promotion_code.ends_at.isoformat() if promotion_code.ends_at else None,
        "maxRedemptions": promotion_code.max_redemptions,
        "maxRedemptionsPerUser": promotion_code.max_redemptions_per_user,
        "appliesToProductType": promotion_code.applies_to_product_type,
        "appliesToProductCode": (
            promotion_code.applies_to_product.code if promotion_code.applies_to_product else ""
        ),
        "appliesToProductName": (
            promotion_code.applies_to_product.name if promotion_code.applies_to_product else ""
        ),
        "appliesToPriceCode": (
            promotion_code.applies_to_price.code if promotion_code.applies_to_price else ""
        ),
        "appliesToPriceLabel": (
            promotion_code.applies_to_price.label if promotion_code.applies_to_price else ""
        ),
        "sourceType": promotion_code.source_type,
        "sourceId": promotion_code.source_id,
    }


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
                "bonusProductCode": "",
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
            "bonusProductCode": promotion.bonus_product.code if promotion.bonus_product else "",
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
