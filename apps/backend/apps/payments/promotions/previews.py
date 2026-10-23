from ..catalog_sync import get_price_or_raise, get_product_or_raise
from ..exceptions import PaymentCheckoutError
from ..models import PaymentPrice, PaymentProduct
from .calculations import calculate_promotion
from .payloads import PromotionCalculation, PromotionPreview
from .validation import resolve_standalone_promotion_code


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
    promotion_code, product = resolve_standalone_promotion_code(user=user, raw_code=raw_code)
    return PromotionPreview(
        promotion=PromotionCalculation(
            promotion_code=promotion_code,
            original_amount=0,
            discount_amount=0,
            final_amount=0,
        ),
        product=product,
        price=None,
        currency=promotion_code.currency,
    )
