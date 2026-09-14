from ..catalog_sync import get_price_or_raise, get_product_or_raise
from ..exceptions import PaymentCheckoutError
from ..models import PaymentPrice, PaymentProduct
from .calculations import calculate_promotion
from .payloads import PromotionPreview
from .validation import get_promotion_code_or_none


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
    if promotion_code is None:
        raise PaymentCheckoutError(
            "Nie znamy takiego kodu. Sprawdź pisownię.", code="promotion_code_unknown"
        )
    if promotion_code.requires_purchase or not promotion_code.bonus_entitlement_code:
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
