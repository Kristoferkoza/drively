from django.contrib import admin

from ..models import PaymentEntitlement, PaymentSubscription
from .read_only import OperatorApiOnlyAdmin


@admin.register(PaymentEntitlement)
class PaymentEntitlementAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "user",
        "code",
        "label",
        "status",
        "grant_source",
        "granted_by",
        "expires_at",
    )
    list_filter = ("status", "grant_source", "code")
    search_fields = (
        "user__email",
        "granted_by__email",
        "code",
        "label",
        "grant_reason",
        "grant_reference",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentSubscription)
class PaymentSubscriptionAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "user",
        "product",
        "price",
        "status",
        "current_period_end",
        "cancel_at_period_end",
    )
    list_filter = ("status", "cancel_at_period_end", "product__product_type")
    search_fields = (
        "user__email",
        "product__code",
        "price__code",
        "checkout_session__provider_reference",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
