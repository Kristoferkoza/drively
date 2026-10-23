from decimal import ROUND_HALF_UP, Decimal
from typing import TYPE_CHECKING

from .choices import PaymentRefundType

if TYPE_CHECKING:
    from .models import PaymentCheckoutSession

PERCENTAGE_BASE = Decimal("100.00")


def calculate_platform_fee(amount: int, commission_rate: Decimal) -> int:
    return int(
        (Decimal(amount) * commission_rate / PERCENTAGE_BASE).quantize(
            Decimal(1),
            rounding=ROUND_HALF_UP,
        )
    )


def calculate_proportional_amount(*, base_amount: int, amount: int, total_amount: int) -> int:
    if total_amount <= 0 or base_amount <= 0 or amount <= 0:
        return 0
    return int(
        (Decimal(base_amount) * Decimal(amount) / Decimal(total_amount)).quantize(
            Decimal(1),
            rounding=ROUND_HALF_UP,
        )
    )


def refund_fee_split(
    *, session: "PaymentCheckoutSession", amount: int, refund_type: str
) -> tuple[int, int, int]:
    """The platform fee, the operator fee and the seller's share a refund of ``amount`` takes back."""
    # A late cancellation keeps the whole commission, the intermediation being
    # delivered at enrollment, and the other two correct it in proportion.
    platform_fee_amount = (
        0
        if refund_type == PaymentRefundType.LATE_CANCELLATION
        else calculate_proportional_amount(
            base_amount=session.platform_fee_amount,
            amount=amount,
            total_amount=session.amount,
        )
    )
    provider_fee_amount = calculate_proportional_amount(
        base_amount=session.provider_fee_amount,
        amount=amount,
        total_amount=session.amount,
    )
    return platform_fee_amount, provider_fee_amount, amount - platform_fee_amount


def calculate_percentage_discount(amount: int, discount_percent: Decimal) -> int:
    if amount <= 0 or discount_percent <= 0:
        return 0
    return min(
        amount,
        int(
            (Decimal(amount) * discount_percent / PERCENTAGE_BASE).quantize(
                Decimal(1),
                rounding=ROUND_HALF_UP,
            )
        ),
    )
