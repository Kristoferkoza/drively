from django.contrib import admin

from ..models import PaymentOrder, PaymentOrderLine
from .read_only import OperatorApiOnlyAdmin


class PaymentOrderLineInline(admin.TabularInline):
    model = PaymentOrderLine
    extra = 0
    fields = (
        "line_key",
        "product",
        "price",
        "label",
        "quantity",
        "unit_amount",
        "total_amount",
        "currency",
        "source_type",
        "source_id",
    )


@admin.register(PaymentOrder)
class PaymentOrderAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "uuid",
        "user",
        "status",
        "amount",
        "platform_fee_amount",
        "provider_fee_amount",
        "seller_amount",
        "currency",
        "source_type",
        "paid_at",
    )
    list_filter = ("status", "currency", "source_type")
    search_fields = (
        "uuid",
        "user__email",
        "checkout_session__provider_reference",
        "source_label",
        "source_id",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    inlines = (PaymentOrderLineInline,)


@admin.register(PaymentOrderLine)
class PaymentOrderLineAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "order",
        "line_key",
        "product",
        "price",
        "label",
        "quantity",
        "total_amount",
        "currency",
    )
    list_filter = ("currency", "product__product_type", "source_type")
    search_fields = ("label", "order__uuid", "source_id")
    readonly_fields = ("uuid", "created_at", "updated_at")
