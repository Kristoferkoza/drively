from django.contrib import admin

from ..models import PaymentPromotionCode, PaymentPromotionRedemption
from .read_only import OperatorApiOnlyAdmin


@admin.register(PaymentPromotionCode)
class PaymentPromotionCodeAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "code",
        "name",
        "discount_type",
        "discount_percent",
        "discount_amount",
        "requires_purchase",
        "bonus_entitlement_code",
        "max_redemptions",
        "redeemed_count",
        "is_active",
    )
    list_filter = (
        "discount_type",
        "requires_purchase",
        "applies_to_product_type",
        "currency",
        "is_active",
    )
    search_fields = ("code", "name", "description", "source_type", "source_id")
    readonly_fields = ("uuid", "redeemed_count", "created_at", "updated_at")


@admin.register(PaymentPromotionRedemption)
class PaymentPromotionRedemptionAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "promotion_code",
        "user",
        "status",
        "original_amount",
        "discount_amount",
        "final_amount",
        "bonus_entitlement",
        "redeemed_at",
    )
    list_filter = ("status", "currency", "promotion_code__discount_type")
    search_fields = (
        "promotion_code__code",
        "promotion_code__name",
        "user__email",
        "checkout_session__provider_reference",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
