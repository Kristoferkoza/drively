import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0009_payment_orders"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentRefund",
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
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                (
                    "provider",
                    models.CharField(
                        choices=[
                            ("DEMO", "Demo"),
                            ("MANUAL", "Ręczna"),
                            ("EXTERNAL", "Zewnętrzna"),
                        ],
                        default="DEMO",
                        max_length=32,
                    ),
                ),
                ("provider_reference", models.CharField(max_length=120, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Oczekuje"),
                            ("SUCCEEDED", "Zwrócony"),
                            ("FAILED", "Nieudany"),
                            ("CANCELLED", "Anulowany"),
                        ],
                        default="PENDING",
                        max_length=20,
                    ),
                ),
                ("amount", models.PositiveIntegerField()),
                ("platform_fee_amount", models.PositiveIntegerField(default=0)),
                ("seller_amount", models.PositiveIntegerField(default=0)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("reason", models.CharField(blank=True, max_length=255)),
                ("processed_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="refunds",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "order",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="refunds",
                        to="payments.paymentorder",
                    ),
                ),
                (
                    "seller_account",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="refunds",
                        to="payments.paymentselleraccount",
                    ),
                ),
                (
                    "transaction",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="refunds",
                        to="payments.paymenttransaction",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("CHECKOUT_CREATED", "Utworzenie checkoutu"),
                    ("ORDER_CREATED", "Utworzenie zamówienia"),
                    ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                    ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                    ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                    ("REFUND_CREATED", "Utworzenie zwrotu"),
                    ("REFUND_SUCCEEDED", "Zrealizowanie zwrotu"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="paymentproviderevent",
            name="refund",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="provider_events",
                to="payments.paymentrefund",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentrefund",
            index=models.Index(
                fields=["checkout_session", "status"],
                name="payments_pa_checkou_5edb92_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentrefund",
            index=models.Index(
                fields=["seller_account", "status", "processed_at"],
                name="payments_pa_seller__f8f5e8_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentrefund",
            index=models.Index(
                fields=["provider", "provider_reference"],
                name="payments_pa_provide_0fbc07_idx",
            ),
        ),
    ]
