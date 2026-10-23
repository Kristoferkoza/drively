from apps.payments.models import (
    PaymentCommissionPolicy,
    PaymentPayout,
    PaymentPrice,
    PaymentProduct,
    PaymentProviderFeePolicy,
    PaymentSellerAccount,
)


def get_public_products():
    """What is on sale right now, as the buyer's catalogue lists it."""

    return (
        PaymentProduct.objects.filter(is_active=True)
        .prefetch_related("prices")
        .order_by("product_type", "name")
    )


def get_all_products():
    """Every product including the withdrawn ones, for the internal catalogue."""

    return PaymentProduct.objects.all().prefetch_related("prices")


def get_product_by_code(code: str):
    """The product a write names by its code, or ``None``."""

    return PaymentProduct.objects.filter(code=code).first()


def get_all_prices():
    """Every price with the product it belongs to."""

    return PaymentPrice.objects.select_related("product")


def get_price_by_code(code: str):
    """The price a write names by its code, or ``None``."""

    return PaymentPrice.objects.filter(code=code).first()


def get_all_seller_accounts():
    """Every seller account with the payouts already made to it."""

    return PaymentSellerAccount.objects.all().prefetch_related("payouts")


def get_seller_account_by_uuid(uuid):
    """The seller account a write names, or ``None``."""

    return PaymentSellerAccount.objects.filter(uuid=uuid).first()


def get_all_payouts():
    """Every payout, named by the account it settles."""

    return PaymentPayout.objects.select_related("seller_account").prefetch_related(
        "checkout_sessions"
    )


def get_all_commission_policies():
    """The commission rules, the one that wins read first."""

    return PaymentCommissionPolicy.objects.order_by("-priority", "code")


def get_all_provider_fee_policies():
    """The provider fee rules, the one that wins read first."""

    return PaymentProviderFeePolicy.objects.order_by("-priority", "code")
