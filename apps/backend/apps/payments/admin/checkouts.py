from django.contrib import admin

from ..choices import PaymentProvider
from ..models import (
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentTransaction,
)
from .read_only import OperatorApiOnlyAdmin


@admin.register(PaymentCheckoutSession)
class PaymentCheckoutSessionAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "provider_reference",
        "idempotency_key",
        "user",
        "product",
        "status",
        "amount",
        "platform_fee_amount",
        "provider_fee_amount",
        "seller_amount",
        "promotion_code",
        "promotion_discount_amount",
        "commission_policy",
        "provider_fee_policy",
        "seller_account",
        "source_type",
        "completed_at",
    )
    list_filter = (
        "status",
        "provider",
        "product__product_type",
        "commission_policy",
        "provider_fee_policy",
        "promotion_code",
        "seller_account__account_type",
        "source_type",
    )
    search_fields = (
        "provider_reference",
        "idempotency_key",
        "promotion_code__code",
        "user__email",
        "source_label",
        "source_id",
    )
    readonly_fields = (
        "uuid",
        "provider_reference",
        "product_type",
        "access_mode",
        "access_duration_days",
        "promotion_code",
        "promotion_code_snapshot",
        "created_at",
        "updated_at",
    )


@admin.register(PaymentCheckoutConsent)
class PaymentCheckoutConsentAdmin(admin.ModelAdmin):
    list_display = (
        "checkout_session",
        "consent_type",
        "version",
        "accepted_at",
    )
    list_filter = ("consent_type", "version")
    search_fields = (
        "checkout_session__provider_reference",
        "checkout_session__user__email",
        "label",
    )
    readonly_fields = ("uuid", "accepted_at", "created_at", "updated_at")


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "provider_reference",
        "checkout_session",
        "provider",
        "status",
        "amount",
        "provider_fee_amount",
        "currency",
        "processed_at",
    )
    list_filter = ("status", "provider", "currency")
    search_fields = (
        "provider_reference",
        "checkout_session__provider_reference",
        "checkout_session__user__email",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentRefund)
class PaymentRefundAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "provider_reference",
        "checkout_session",
        "status",
        "amount",
        "platform_fee_amount",
        "provider_fee_amount",
        "seller_amount",
        "currency",
        "processed_at",
    )
    list_filter = ("status", "provider", "currency", "seller_account__account_type")
    search_fields = (
        "provider_reference",
        "checkout_session__provider_reference",
        "checkout_session__user__email",
        "reason",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentProviderEvent)
class PaymentProviderEventAdmin(admin.ModelAdmin):
    list_display = (
        "event_id",
        "event_type",
        "provider",
        "status",
        "checkout_session",
        "transaction",
        "refund",
        "processed_at",
    )
    list_filter = ("event_type", "status", "provider")
    search_fields = (
        "event_id",
        "checkout_session__provider_reference",
        "transaction__provider_reference",
        "error",
    )
    readonly_fields = ("uuid", "status", "created_at", "updated_at")

    # The platform's own record (the operator's writes with their author among them) stays as written.
    def has_change_permission(self, request, obj=None):
        return _not_manual(obj) and super().has_change_permission(request, obj)

    def has_delete_permission(self, request, obj=None):
        return _not_manual(obj) and super().has_delete_permission(request, obj)


def _not_manual(event) -> bool:
    return event is None or event.provider != PaymentProvider.MANUAL
