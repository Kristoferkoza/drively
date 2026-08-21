import uuid

from django.conf import settings
from django.db import models

from ..choices import PaymentBillingDocumentStatus, PaymentBillingDocumentType


class PaymentBillingDocument(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="payment_billing_documents",
        on_delete=models.CASCADE,
    )
    checkout_session = models.ForeignKey(
        "PaymentCheckoutSession",
        related_name="billing_documents",
        on_delete=models.CASCADE,
    )
    order = models.ForeignKey(
        "PaymentOrder",
        related_name="billing_documents",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    document_type = models.CharField(
        max_length=20,
        choices=PaymentBillingDocumentType.choices,
        default=PaymentBillingDocumentType.RECEIPT,
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentBillingDocumentStatus.choices,
        default=PaymentBillingDocumentStatus.ISSUED,
    )
    number = models.CharField(max_length=80, unique=True)
    buyer_name = models.CharField(max_length=180)
    buyer_tax_id = models.CharField(max_length=32, blank=True)
    buyer_email = models.EmailField(blank=True)
    # Snapshotted from the checkout session's seller account at issue time, the
    # same way buyer_name is (QA-FIN-002): the document names who actually sold
    # the product, blank when the session has no third-party seller_account
    # (Drively is the seller itself, e.g. a first-party subscription).
    seller_name = models.CharField(max_length=180, blank=True)
    issue_date = models.DateField()
    sale_date = models.DateField()
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="PLN")
    provider_reference = models.CharField(max_length=120, blank=True)
    download_url = models.CharField(max_length=255, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-issue_date", "-created_at")
        constraints = [
            models.UniqueConstraint(
                fields=("checkout_session", "document_type"),
                name="uniq_payment_billing_document_checkout_type",
            )
        ]
        indexes = [
            models.Index(fields=("user", "status", "issue_date")),
            models.Index(fields=("checkout_session", "status")),
            models.Index(fields=("document_type", "issue_date")),
            models.Index(fields=("number",)),
        ]

    def __str__(self) -> str:
        return f"{self.number} - {self.status}"
