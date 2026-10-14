from django.contrib import admin

from ..models import (
    PaymentCommissionPolicy,
    PaymentPrice,
    PaymentProduct,
    PaymentProviderFeePolicy,
)
from .read_only import OperatorApiOnlyAdmin


class PaymentPriceInline(admin.TabularInline):
    model = PaymentPrice
    extra = 0
    fields = (
        "code",
        "label",
        "amount",
        "currency",
        "billing_period",
        "duration_days",
        "platform_commission_rate",
        "is_active",
        "sort_order",
    )


@admin.register(PaymentProduct)
class PaymentProductAdmin(OperatorApiOnlyAdmin):
    list_display = ("code", "name", "product_type", "access_mode", "is_active")
    list_filter = ("product_type", "access_mode", "is_active")
    search_fields = ("code", "name")
    inlines = (PaymentPriceInline,)


@admin.register(PaymentPrice)
class PaymentPriceAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "code",
        "product",
        "label",
        "amount",
        "currency",
        "billing_period",
        "duration_days",
        "platform_commission_rate",
        "is_active",
    )
    list_filter = ("billing_period", "is_active", "product__product_type")
    search_fields = ("code", "label", "product__name")


@admin.register(PaymentCommissionPolicy)
class PaymentCommissionPolicyAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "code",
        "name",
        "product_type",
        "source_type",
        "source_id",
        "rate",
        "fixed_fee_amount",
        "min_fee_amount",
        "max_fee_amount",
        "priority",
        "is_active",
    )
    list_filter = ("product_type", "source_type", "currency", "is_active")
    search_fields = ("code", "name", "source_type", "source_id")
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentProviderFeePolicy)
class PaymentProviderFeePolicyAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "code",
        "name",
        "provider",
        "product_type",
        "source_type",
        "source_id",
        "rate",
        "fixed_fee_amount",
        "min_fee_amount",
        "max_fee_amount",
        "priority",
        "is_active",
    )
    list_filter = ("provider", "product_type", "source_type", "currency", "is_active")
    search_fields = ("code", "name", "source_type", "source_id")
    readonly_fields = ("uuid", "created_at", "updated_at")
