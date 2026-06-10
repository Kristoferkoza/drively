from django.contrib import admin

from .models import (
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentCommissionPolicy,
    PaymentEntitlement,
    PaymentOrder,
    PaymentOrderLine,
    PaymentPayout,
    PaymentPrice,
    PaymentProviderEvent,
    PaymentProviderFeePolicy,
    PaymentProduct,
    PaymentRefund,
    PaymentSellerAccount,
    PaymentSubscription,
    PaymentTransaction,
)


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
class PaymentProductAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "product_type", "access_mode", "is_active")
    list_filter = ("product_type", "access_mode", "is_active")
    search_fields = ("code", "name")
    inlines = (PaymentPriceInline,)


@admin.register(PaymentPrice)
class PaymentPriceAdmin(admin.ModelAdmin):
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
class PaymentCommissionPolicyAdmin(admin.ModelAdmin):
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
class PaymentProviderFeePolicyAdmin(admin.ModelAdmin):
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


@admin.register(PaymentCheckoutSession)
class PaymentCheckoutSessionAdmin(admin.ModelAdmin):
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
        "seller_account__account_type",
        "source_type",
    )
    search_fields = (
        "provider_reference",
        "idempotency_key",
        "user__email",
        "source_label",
        "source_id",
    )
    readonly_fields = ("uuid", "provider_reference", "created_at", "updated_at")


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
class PaymentOrderAdmin(admin.ModelAdmin):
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
class PaymentOrderLineAdmin(admin.ModelAdmin):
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


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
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
class PaymentRefundAdmin(admin.ModelAdmin):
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
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentEntitlement)
class PaymentEntitlementAdmin(admin.ModelAdmin):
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
class PaymentSubscriptionAdmin(admin.ModelAdmin):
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


@admin.register(PaymentSellerAccount)
class PaymentSellerAccountAdmin(admin.ModelAdmin):
    list_display = (
        "display_name",
        "account_type",
        "status",
        "onboarding_status",
        "settlement_model",
        "provider",
        "currency",
        "source_type",
        "source_id",
    )
    list_filter = (
        "account_type",
        "status",
        "onboarding_status",
        "settlement_model",
        "provider",
        "currency",
    )
    search_fields = ("display_name", "source_type", "source_id", "provider_account_id")
    readonly_fields = ("uuid", "created_at", "updated_at")


@admin.register(PaymentPayout)
class PaymentPayoutAdmin(admin.ModelAdmin):
    list_display = (
        "seller_account",
        "status",
        "period_start",
        "period_end",
        "gross_amount",
        "platform_fee_amount",
        "provider_fee_amount",
        "payout_amount",
        "paid_at",
    )
    list_filter = ("status", "currency", "seller_account__account_type")
    search_fields = ("seller_account__display_name", "payout_reference", "notes")
    readonly_fields = ("uuid", "created_at", "updated_at")
