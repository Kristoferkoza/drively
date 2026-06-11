from decimal import Decimal

from .catalog import (
    get_catalog_items,
    get_commission_policy_items,
    get_provider_fee_policy_items,
)
from .choices import PaymentProvider
from .exceptions import PaymentCheckoutError
from .models import (
    PaymentCommissionPolicy,
    PaymentPrice,
    PaymentProduct,
    PaymentProviderFeePolicy,
)


def sync_commission_policies():
    for item in get_commission_policy_items():
        PaymentCommissionPolicy.objects.update_or_create(
            code=item["code"],
            defaults={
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
            },
        )


def sync_provider_fee_policies():
    for item in get_provider_fee_policy_items():
        PaymentProviderFeePolicy.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "provider": item.get("provider", PaymentProvider.DEMO),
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
            },
        )


def sync_payment_catalog():
    sync_commission_policies()
    sync_provider_fee_policies()
    for item in get_catalog_items():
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
        raise PaymentCheckoutError("Produkt płatniczy nie jest dostępny.") from exc


def get_price_or_raise(code: str) -> PaymentPrice:
    try:
        return PaymentPrice.objects.select_related("product").get(
            code=code,
            is_active=True,
            product__is_active=True,
        )
    except PaymentPrice.DoesNotExist as exc:
        raise PaymentCheckoutError("Cena płatnicza nie jest dostępna.") from exc
