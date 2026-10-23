from decimal import Decimal
from types import SimpleNamespace

from apps.payments.choices import PaymentRefundType
from apps.payments.money import (
    calculate_percentage_discount,
    calculate_platform_fee,
    refund_fee_split,
)


def test_calculate_platform_fee_uses_percentage_rate():
    assert calculate_platform_fee(4000, Decimal("1.50")) == 60
    assert calculate_platform_fee(39, Decimal("10.00")) == 4
    assert calculate_platform_fee(15, Decimal("1.20")) == 0
    assert calculate_platform_fee(79, Decimal("1.20")) == 1


def test_calculate_percentage_discount_uses_percentage_rate():
    assert calculate_percentage_discount(15, Decimal("20.00")) == 3
    assert calculate_percentage_discount(100, Decimal("5.00")) == 5
    assert calculate_percentage_discount(15, Decimal("100.00")) == 15


def test_a_refund_takes_back_each_fee_in_proportion():
    session = SimpleNamespace(amount=4000, platform_fee_amount=60, provider_fee_amount=40)

    assert refund_fee_split(
        session=session, amount=1000, refund_type=PaymentRefundType.WITHDRAWAL
    ) == (15, 10, 985)


def test_a_late_cancellation_keeps_the_whole_commission():
    session = SimpleNamespace(amount=4000, platform_fee_amount=60, provider_fee_amount=40)

    assert refund_fee_split(
        session=session, amount=1000, refund_type=PaymentRefundType.LATE_CANCELLATION
    ) == (0, 10, 1000)
