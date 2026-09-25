import pytest

from apps.payments.fees import calculate_commission, calculate_provider_fee
from apps.payments.models import (
    PaymentCommissionPolicy,
    PaymentProduct,
    PaymentProviderFeePolicy,
)

pytestmark = pytest.mark.django_db

SOURCE = {"source_type": "school_service", "source_id": "fee-bounds-demo"}


@pytest.mark.parametrize(
    ("terms", "amount", "fee"),
    [
        ({"rate": "1.00", "min_fee_amount": 50}, 1000, 50),
        ({"rate": "10.00", "fixed_fee_amount": 20, "max_fee_amount": 70}, 1000, 70),
        ({"rate": "0.00", "fixed_fee_amount": 500}, 300, 300),
    ],
)
def test_commission_and_provider_fee_apply_policy_bounds_alike(terms, amount, fee):
    product = PaymentProduct.objects.get(code="school-service")
    for model in (PaymentCommissionPolicy, PaymentProviderFeePolicy):
        model.objects.create(
            code=f"bounds-{model.__name__.lower()}",
            name="Granice opłaty",
            product_type=product.product_type,
            priority=900,
            **SOURCE,
            **terms,
        )

    commission = calculate_commission(amount=amount, product=product, **SOURCE)
    provider_fee = calculate_provider_fee(amount=amount, product=product, **SOURCE)

    assert commission.policy.code == "bounds-paymentcommissionpolicy"
    assert (commission.platform_fee_amount, commission.seller_amount) == (fee, amount - fee)
    assert provider_fee.policy.code == "bounds-paymentproviderfeepolicy"
    assert provider_fee.provider_fee_amount == fee
