from django.contrib import admin

from ..models import PaymentComplaint
from .read_only import OperatorApiOnlyAdmin


@admin.register(PaymentComplaint)
class PaymentComplaintAdmin(OperatorApiOnlyAdmin):
    list_display = (
        "subject",
        "complaint_type",
        "status",
        "user",
        "checkout_session",
        "requested_amount",
        "currency",
        "refund",
        "handled_by",
        "handled_at",
        "created_at",
    )
    list_filter = (
        "complaint_type",
        "status",
        "currency",
        "refund__status",
        "handled_at",
        "created_at",
    )
    search_fields = (
        "subject",
        "message",
        "contact_email",
        "user__email",
        "handled_by__email",
        "checkout_session__provider_reference",
    )
    readonly_fields = ("uuid", "created_at", "updated_at")
    raw_id_fields = ("checkout_session", "refund", "user", "handled_by")
