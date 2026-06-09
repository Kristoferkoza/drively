# Generated for Drively checkout idempotency and provider event audit trail.

import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0005_payment_transactions"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="idempotency_key",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.CreateModel(
            name="PaymentProviderEvent",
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
                (
                    "event_type",
                    models.CharField(
                        choices=[
                            ("CHECKOUT_CREATED", "Utworzenie checkoutu"),
                            ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                            ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                            ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                        ],
                        max_length=40,
                    ),
                ),
                ("event_id", models.CharField(max_length=160, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Oczekuje"),
                            ("PROCESSED", "Przetworzone"),
                            ("SKIPPED", "Pominięte"),
                            ("FAILED", "Błąd"),
                        ],
                        default="PROCESSED",
                        max_length=20,
                    ),
                ),
                ("processed_at", models.DateTimeField(blank=True, null=True)),
                ("payload", models.JSONField(blank=True, default=dict)),
                ("error", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="provider_events",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "transaction",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="provider_events",
                        to="payments.paymenttransaction",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AddConstraint(
            model_name="paymentcheckoutsession",
            constraint=models.UniqueConstraint(
                condition=~models.Q(idempotency_key=""),
                fields=("user", "idempotency_key"),
                name="uniq_payment_checkout_idempotency_key",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(
                fields=["user", "idempotency_key"],
                name="payments_co_user_idem_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentproviderevent",
            index=models.Index(
                fields=["provider", "event_id"],
                name="payments_evt_provider_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentproviderevent",
            index=models.Index(
                fields=["status", "created_at"],
                name="payments_evt_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentproviderevent",
            index=models.Index(
                fields=["event_type", "created_at"],
                name="payments_evt_type_idx",
            ),
        ),
    ]
