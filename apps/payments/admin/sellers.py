from django.contrib import admin

from ..models import PaymentPayout, PaymentSellerAccount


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
