from decimal import Decimal

from apps.payments.money import calculate_percentage_discount, calculate_platform_fee


def test_calculate_platform_fee_uses_percentage_rate():
    assert calculate_platform_fee(4000, Decimal("1.50")) == 60
    assert calculate_platform_fee(39, Decimal("10.00")) == 4
    assert calculate_platform_fee(15, Decimal("1.20")) == 0
    assert calculate_platform_fee(79, Decimal("1.20")) == 1


def test_calculate_percentage_discount_uses_percentage_rate():
    assert calculate_percentage_discount(15, Decimal("20.00")) == 3
    assert calculate_percentage_discount(100, Decimal("5.00")) == 5
    assert calculate_percentage_discount(15, Decimal("100.00")) == 15
