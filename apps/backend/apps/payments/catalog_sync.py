from decimal import Decimal

from .catalog import (
    DEFAULT_COMMISSION_POLICIES,
    DEFAULT_PAYMENT_CATALOG,
    DEFAULT_PROVIDER_FEE_POLICIES,
)
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentCommissionPolicy,
    PaymentPrice,
    PaymentProduct,
    PaymentProviderFeePolicy,
)


def _sync_fee_policies(model, items):
    for item in items:
        defaults = {
            "name": item["name"],
            "product_type": item.get("product_type", ""),
            "source_type": item.get("source_type", ""),
            "source_id": item.get("source_id", ""),
            "rate": item.get("rate", Decimal("0.00")),
            "fixed_fee_amount": item.get("fixed_fee_amount", 0),
            "min_fee_amount": item.get("min_fee_amount", 0),
            "max_fee_amount": item.get("max_fee_amount"),
            "currency": item.get("currency", "PLN"),
            "priority": item.get("priority", 100),
            "is_active": item.get("is_active", True),
            "metadata": item.get("metadata", {}),
        }
        if "provider" in item:
            defaults["provider"] = item["provider"]
        model.objects.update_or_create(code=item["code"], defaults=defaults)


def sync_commission_policies():
    _sync_fee_policies(PaymentCommissionPolicy, DEFAULT_COMMISSION_POLICIES)


def sync_provider_fee_policies():
    _sync_fee_policies(PaymentProviderFeePolicy, DEFAULT_PROVIDER_FEE_POLICIES)


def sync_payment_catalog():
    sync_commission_policies()
    sync_provider_fee_policies()
    for item in DEFAULT_PAYMENT_CATALOG:
        product, _created = PaymentProduct.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "description": item["description"],
                "product_type": item["product_type"],
                "access_mode": item["access_mode"],
                "is_active": True,
                "metadata": item.get("metadata", {}),
            },
        )
        for price_data in item["prices"]:
            PaymentPrice.objects.update_or_create(
                code=price_data["code"],
                defaults={
                    "product": product,
                    "label": price_data["label"],
                    "amount": price_data["amount"],
                    "currency": price_data.get("currency", "PLN"),
                    "billing_period": price_data["billing_period"],
                    "duration_days": price_data.get("duration_days"),
                    "platform_commission_rate": price_data["platform_commission_rate"],
                    "is_active": price_data.get("is_active", True),
                    "sort_order": price_data.get("sort_order", 0),
                    "metadata": price_data.get("metadata", {}),
                },
            )


def get_product_or_raise(code: str) -> PaymentProduct:
    try:
        return PaymentProduct.objects.get(code=code, is_active=True)
    except PaymentProduct.DoesNotExist as exc:
        raise PaymentCheckoutError(
            "Ta oferta nie jest już dostępna. Odśwież stronę i wybierz ją ponownie."
        ) from exc


def get_price_or_raise(code: str) -> PaymentPrice:
    try:
        return PaymentPrice.objects.select_related("product").get(
            code=code,
            is_active=True,
            product__is_active=True,
        )
    except PaymentPrice.DoesNotExist as exc:
        raise PaymentCheckoutError(
            "Ta oferta nie jest już dostępna. Odśwież stronę i wybierz ją ponownie."
        ) from exc
