# Generated for Drively checkout transaction status MVP.

import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0004_provider_split_settlement_fields"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentcheckoutsession",
            name="scenario",
            field=models.CharField(
                choices=[
                    ("success", "Sukces"),
                    ("failure", "Odrzucona"),
                    ("pending", "Oczekuje"),
                    ("requires_action", "Wymaga działania"),
                    ("cancelled", "Anulowana"),
                    ("expired", "Wygasła"),
                ],
                default="success",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="paymentcheckoutsession",
            name="status",
            field=models.CharField(
                choices=[
                    ("PENDING", "Oczekuje"),
                    ("REQUIRES_ACTION", "Wymaga działania"),
                    ("SUCCEEDED", "Opłacona"),
                    ("FAILED", "Odrzucona"),
                    ("CANCELLED", "Anulowana"),
                    ("EXPIRED", "Wygasła"),
                ],
                default="PENDING",
                max_length=20,
            ),
        ),
        migrations.CreateModel(
            name="PaymentTransaction",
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
                            ("CREATED", "Utworzona"),
                            ("REQUIRES_ACTION", "Wymaga działania"),
                            ("SUCCEEDED", "Udana"),
                            ("FAILED", "Nieudana"),
                            ("CANCELLED", "Anulowana"),
                            ("EXPIRED", "Wygasła"),
                            ("REFUNDED", "Zwrócona"),
                        ],
                        default="CREATED",
                        max_length=24,
                    ),
                ),
                ("amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("failure_reason", models.CharField(blank=True, max_length=255)),
                ("processed_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="transactions",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AddIndex(
            model_name="paymenttransaction",
            index=models.Index(
                fields=["checkout_session", "status"],
                name="payments_tx_session_2c2f31_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymenttransaction",
            index=models.Index(
                fields=["provider", "provider_reference"],
                name="payments_tx_provider_d4203e_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymenttransaction",
            index=models.Index(
                fields=["status", "processed_at"],
                name="payments_tx_status_9f745f_idx",
            ),
        ),
    ]
