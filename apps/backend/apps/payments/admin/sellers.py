from django.contrib import admin, messages
from django.contrib.admin import helpers
from django.template.response import TemplateResponse
from django.utils.dateparse import parse_datetime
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
        # A confirmation page first, the way delete_selected does it: it shows the numbers and
        # posts back the submission it showed, so a newer one is refused instead of approved.
        if request.POST.get("post") != "yes":
            return TemplateResponse(
                request,
                "admin/payments/approve_seller_accounts.html",
                {
                    **self.admin_site.each_context(request),
                    "title": "Zatwierdź konta rozliczeniowe",
                    "opts": self.model._meta,
                    "seller_accounts": queryset,
                    "action_checkbox_name": helpers.ACTION_CHECKBOX_NAME,
                },
            )
        for seller_account in queryset:
            reviewed = parse_datetime(request.POST.get(f"reviewed_{seller_account.pk}", ""))
            try:
                approve_seller_account(
                    seller_account, actor=request.user, reviewed_submitted_at=reviewed
                )
            except DRFValidationError as error:
                reasons = " ".join(str(reason) for reason in error.detail.values())
                self.message_user(
                    request,
                    f"{seller_account.display_name}: nie zatwierdzono. {reasons}",
                    level=messages.ERROR,
                )
        return None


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
