from decimal import ROUND_HALF_UP, Decimal

PERCENTAGE_BASE = Decimal("100.00")


def calculate_platform_fee(amount: int, commission_rate: Decimal) -> int:
    return int(
        (Decimal(amount) * commission_rate / PERCENTAGE_BASE).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )
    )


def calculate_proportional_amount(*, base_amount: int, amount: int, total_amount: int) -> int:
    if total_amount <= 0 or base_amount <= 0 or amount <= 0:
        return 0
    return int(
        (Decimal(base_amount) * Decimal(amount) / Decimal(total_amount)).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )
    )


def calculate_percentage_discount(amount: int, discount_percent: Decimal) -> int:
    if amount <= 0 or discount_percent <= 0:
        return 0
    return min(
        amount,
        int(
            (Decimal(amount) * discount_percent / PERCENTAGE_BASE).quantize(
                Decimal("1"),
                rounding=ROUND_HALF_UP,
            )
        ),
    )
