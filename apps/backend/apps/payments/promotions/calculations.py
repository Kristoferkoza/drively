from ..choices import PaymentPromotionDiscountType
from ..exceptions import PaymentCheckoutError
from ..models import PaymentCheckoutSession, PaymentPrice, PaymentProduct
from ..money import calculate_percentage_discount
from .payloads import PromotionCalculation
from .validation import (
    get_promotion_code_or_none,
    normalize_promotion_code,
    validate_promotion_code_usage,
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
