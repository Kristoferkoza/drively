from ..choices import PaymentScenario
from ..exceptions import PaymentCheckoutError
from ..models import (
    PaymentCheckoutSession,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
)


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
