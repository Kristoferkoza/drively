from django.contrib import admin, messages
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import PaymentPayout, PaymentSellerAccount
from ..permissions import PAYMENT_ADMIN_PERMISSION
from ..seller_accounts import approve_seller_account


class OperatorApiOnlyAdmin(admin.ModelAdmin):
    """Read-only here: every change goes through the payment admin API, which applies the rules and records who made it."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PaymentSellerAccount)
class PaymentSellerAccountAdmin(OperatorApiOnlyAdmin):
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
    actions = ("approve_selected",)

    def has_approve_permission(self, request):
        return request.user.has_perm(PAYMENT_ADMIN_PERMISSION)

    @admin.action(description="Zatwierdź konto rozliczeniowe", permissions=("approve",))
    def approve_selected(self, request, queryset):
        for seller_account in queryset:
            try:
                approve_seller_account(seller_account, actor=request.user)
            except DRFValidationError:
                self.message_user(
                    request,
                    f"{seller_account.display_name}: konto nie ma złożonych danych firmy, "
                    "więc nie zostało zatwierdzone.",
                    level=messages.ERROR,
                )


@admin.register(PaymentPayout)
class PaymentPayoutAdmin(OperatorApiOnlyAdmin):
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
