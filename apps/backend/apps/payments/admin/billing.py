from django.contrib import admin

from ..models import PaymentBillingDocument
from .read_only import OperatorApiOnlyAdmin


@admin.register(PaymentBillingDocument)
class PaymentBillingDocumentAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "number",
        "document_type",
        "status",
        "user",
        "checkout_session",
        "amount",
        "currency",
        "issue_date",
    )
    list_filter = ("document_type", "status", "currency", "issue_date")
    search_fields = (
        "number",
        "buyer_name",
        "buyer_tax_id",
        "buyer_email",
        "user__email",
        "checkout_session__provider_reference",
        "provider_reference",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    raw_id_fields = ("user", "checkout_session", "order")
