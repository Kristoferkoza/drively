from django.db import transaction
from django.utils import timezone

from ..choices import PaymentPromotionRedemptionStatus
from ..exceptions import PaymentCheckoutError
from ..models import (
    PaymentCheckoutSession,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)


def normalize_promotion_code(value) -> str:
    return str(value or "").strip().upper()[:40]


def promotion_code_matches_checkout(
    *,
    promotion_code: PaymentPromotionCode,
    product: PaymentProduct | None,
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
        product is None or promotion_code.applies_to_product_type != product.product_type
    ):
        return False
    if promotion_code.applies_to_product_id and (
        product is None or promotion_code.applies_to_product_id != product.id
    ):
        return False
    if (
        price is not None
        and promotion_code.applies_to_price_id
        and (promotion_code.applies_to_price_id != price.id)
    ):
        return False
    if price is None and promotion_code.applies_to_price_id:
        return False
    if promotion_code.source_type and promotion_code.source_type != source_type:
        return False
    return not promotion_code.source_id or promotion_code.source_id == source_id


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


def validate_promotion_code_usage(
    *,
    promotion_code: PaymentPromotionCode,
    user,
    product: PaymentProduct | None,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    requires_purchase: bool,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> None:
    # Lock the code row so two checkouts cannot both pass the redemption limit,
    # and only inside a transaction: the preview endpoint is not atomic, a row
    # lock in autocommit raises, and it could serialise nothing anyway.
    codes = PaymentPromotionCode.objects.all()
    if transaction.get_connection().in_atomic_block:
        codes = codes.select_for_update(of=("self",))
    promotion_code = codes.get(pk=promotion_code.pk)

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
