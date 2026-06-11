# Generated for Drively payments billing documents.

import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0020_subscription_ending_soon_event"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("CHECKOUT_CREATED", "Utworzenie checkoutu"),
                    ("CHECKOUT_SUCCEEDED", "Checkout opłacony"),
                    ("CHECKOUT_FAILED", "Checkout odrzucony"),
                    ("CHECKOUT_CANCELLED", "Checkout anulowany"),
                    ("CHECKOUT_EXPIRED", "Checkout wygasł"),
                    ("ORDER_CREATED", "Utworzenie zamówienia"),
                    ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                    ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                    ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                    ("SUBSCRIPTION_CANCELLED", "Anulowanie odnowienia subskrypcji"),
                    ("SUBSCRIPTION_ENDING_SOON", "Subskrypcja kończy się wkrótce"),
                    ("SUBSCRIPTION_EXPIRED", "Wygaśnięcie subskrypcji"),
                    ("PROMOTION_REDEEMED", "Realizacja promocji"),
                    ("REFUND_CREATED", "Utworzenie zwrotu"),
                    ("REFUND_SUCCEEDED", "Zrealizowanie zwrotu"),
                    ("BILLING_DOCUMENT_ISSUED", "Wystawienie dokumentu sprzedaży"),
                    ("COMPLAINT_CREATED", "Utworzenie zgłoszenia płatniczego"),
                    ("COMPLAINT_UPDATED", "Aktualizacja zgłoszenia płatniczego"),
                ],
                max_length=40,
            ),
        ),
        migrations.CreateModel(
            name="PaymentBillingDocument",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "uuid",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        unique=True,
                    ),
                ),
                (
                    "document_type",
                    models.CharField(
                        choices=[
                            ("RECEIPT", "Rachunek"),
                            ("INVOICE", "Faktura"),
                        ],
                        default="RECEIPT",
                        max_length=20,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("ISSUED", "Wystawiony"),
                            ("CANCELLED", "Anulowany"),
                        ],
                        default="ISSUED",
                        max_length=20,
                    ),
                ),
                ("number", models.CharField(max_length=80, unique=True)),
                ("buyer_name", models.CharField(max_length=180)),
                ("buyer_tax_id", models.CharField(blank=True, max_length=32)),
                ("buyer_email", models.EmailField(blank=True, max_length=254)),
                ("issue_date", models.DateField()),
                ("sale_date", models.DateField()),
                ("amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("provider_reference", models.CharField(blank=True, max_length=120)),
                ("download_url", models.CharField(blank=True, max_length=255)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="billing_documents",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "order",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="billing_documents",
                        to="payments.paymentorder",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_billing_documents",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-issue_date", "-created_at"),
                "indexes": [
                    models.Index(
                        fields=["user", "status", "issue_date"],
                        name="payments_p_user_id_2c2616_idx",
                    ),
                    models.Index(
                        fields=["checkout_session", "status"],
                        name="payments_p_checkou_89c8fc_idx",
                    ),
                    models.Index(
                        fields=["document_type", "issue_date"],
                        name="payments_p_documen_055d08_idx",
                    ),
                    models.Index(fields=["number"], name="payments_p_number_5d8df5_idx"),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("checkout_session", "document_type"),
                        name="uniq_payment_billing_document_checkout_type",
                    )
                ],
            },
        ),
    ]
