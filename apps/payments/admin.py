from django.contrib import admin

from .models import PaymentCheckoutSession, PaymentEntitlement, PaymentPrice, PaymentProduct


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


@admin.register(PaymentCheckoutSession)
class PaymentCheckoutSessionAdmin(admin.ModelAdmin):
    list_display = (
        "provider_reference",
        "user",
        "product",
        "status",
        "amount",
        "platform_fee_amount",
        "seller_amount",
        "source_type",
        "completed_at",
    )
    list_filter = ("status", "provider", "product__product_type", "source_type")
    search_fields = ("provider_reference", "user__email", "source_label", "source_id")
    readonly_fields = ("uuid", "provider_reference", "created_at", "updated_at")


@admin.register(PaymentEntitlement)
class PaymentEntitlementAdmin(admin.ModelAdmin):
    list_display = ("user", "code", "label", "status", "expires_at")
    list_filter = ("status", "code")
    search_fields = ("user__email", "code", "label")
    readonly_fields = ("uuid", "created_at", "updated_at")
