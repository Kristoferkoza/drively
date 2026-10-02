from django.utils import timezone

from apps.common.models import fit_to_column
from apps.payments.choices import (
    CheckoutSessionStatus,
    PaymentBillingDocumentStatus,
    PaymentBillingDocumentType,
    PaymentProviderEventType,
)
from apps.payments.events import build_provider_event_id, record_provider_event
from apps.payments.models import PaymentBillingDocument, PaymentCheckoutSession
from apps.payments.orders import ensure_order_for_session


def get_payment_billing_document_number_prefix(document_type: str) -> str:
    if document_type == PaymentBillingDocumentType.INVOICE:
        return "FV"
    return "R"


def build_payment_billing_document_number(
    *,
    session: PaymentCheckoutSession,
    document_type: str,
    issue_date=None,
) -> str:
    current_issue_date = issue_date or timezone.localdate()
    number_prefix = get_payment_billing_document_number_prefix(document_type)
    checkout_part = str(session.uuid).replace("-", "")[:12].upper()
    return f"DRV/{number_prefix}/{current_issue_date:%Y/%m}/{checkout_part}"


def get_payment_billing_buyer_name(user) -> str:
    full_name = user.get_full_name().strip()
    return full_name or user.email


def issue_demo_billing_document_for_session(
    *,
    session: PaymentCheckoutSession,
    document_type: str = PaymentBillingDocumentType.RECEIPT,
    buyer_name: str = "",
    buyer_tax_id: str = "",
    buyer_email: str = "",
    download_url: str = "",
    metadata: dict | None = None,
) -> PaymentBillingDocument | None:
    if session.status != CheckoutSessionStatus.SUCCEEDED:
        return None

    order = ensure_order_for_session(session)
    issue_date = timezone.localdate()
    completed_at = session.completed_at or timezone.now()
    sale_date = timezone.localtime(completed_at).date()
    normalized_document_type = document_type or PaymentBillingDocumentType.RECEIPT
    normalized_buyer_name = fit_to_column(
        PaymentBillingDocument,
        "buyer_name",
        buyer_name.strip() or get_payment_billing_buyer_name(session.user),
    )
    normalized_buyer_tax_id = buyer_tax_id.strip()
    normalized_buyer_email = buyer_email.strip() or session.user.email
    seller_name = session.seller_account.display_name if session.seller_account else ""
    document_number = build_payment_billing_document_number(
        session=session,
        document_type=normalized_document_type,
        issue_date=issue_date,
    )

    document, created = PaymentBillingDocument.objects.update_or_create(
        checkout_session=session,
        document_type=normalized_document_type,
        defaults={
            "user": session.user,
            "order": order,
            "status": PaymentBillingDocumentStatus.ISSUED,
            "number": document_number,
            "buyer_name": normalized_buyer_name,
            "buyer_tax_id": normalized_buyer_tax_id,
            "buyer_email": normalized_buyer_email,
            "seller_name": seller_name,
            "issue_date": issue_date,
            "sale_date": sale_date,
            "amount": session.amount,
            "currency": session.currency,
            "provider_reference": session.provider_reference,
            "download_url": download_url.strip(),
            "metadata": {
                "provider": session.provider,
                "sourceType": session.source_type,
                "sourceId": session.source_id,
                "sourceLabel": session.source_label,
                "orderUuid": str(order.uuid),
                "demoDocument": True,
                **(metadata or {}),
            },
        },
    )

    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.BILLING_DOCUMENT_ISSUED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=(
                    f"{PaymentProviderEventType.BILLING_DOCUMENT_ISSUED}:{document.document_type}"
                ),
            ),
            checkout_session=session,
            payload={
                "documentUuid": str(document.uuid),
                "documentType": document.document_type,
                "number": document.number,
                "status": document.status,
                "amount": document.amount,
                "currency": document.currency,
                "issueDate": document.issue_date.isoformat(),
                "demoDocument": True,
            },
        )

    return document
