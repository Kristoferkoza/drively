# Generated for Drively seller settlements MVP.

import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0002_payment_subscription"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentSellerAccount",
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
                    "account_type",
                    models.CharField(
                        choices=[
                            ("PLATFORM", "Drively"),
                            ("SCHOOL", "Szkoła jazdy"),
                            ("AUTHOR", "Autor materiałów"),
                        ],
                        max_length=20,
                    ),
                ),
                ("source_type", models.CharField(max_length=60)),
                ("source_id", models.CharField(max_length=120)),
                ("display_name", models.CharField(max_length=180)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("ACTIVE", "Aktywne"),
                            ("NEEDS_VERIFICATION", "Wymaga weryfikacji"),
                            ("DISABLED", "Wyłączone"),
                        ],
                        default="ACTIVE",
                        max_length=24,
                    ),
                ),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("account_type", "display_name"),
            },
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="seller_account",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="checkout_sessions",
                to="payments.paymentselleraccount",
            ),
        ),
        migrations.CreateModel(
            name="PaymentPayout",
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
                    "status",
                    models.CharField(
                        choices=[
                            ("DRAFT", "Szkic"),
                            ("PENDING", "Oczekuje"),
                            ("PAID", "Wypłacona"),
                            ("FAILED", "Odrzucona"),
                            ("CANCELLED", "Anulowana"),
                        ],
                        default="DRAFT",
                        max_length=20,
                    ),
                ),
                ("period_start", models.DateField()),
                ("period_end", models.DateField()),
                ("gross_amount", models.PositiveIntegerField(default=0)),
                ("platform_fee_amount", models.PositiveIntegerField(default=0)),
                ("provider_fee_amount", models.PositiveIntegerField(default=0)),
                ("seller_amount", models.PositiveIntegerField(default=0)),
                ("payout_amount", models.PositiveIntegerField(default=0)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("payout_reference", models.CharField(blank=True, max_length=120)),
                ("scheduled_at", models.DateTimeField(blank=True, null=True)),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("notes", models.CharField(blank=True, max_length=255)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "seller_account",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payouts",
                        to="payments.paymentselleraccount",
                    ),
                ),
            ],
            options={
                "ordering": ("-period_end", "-created_at"),
            },
        ),
        migrations.AddConstraint(
            model_name="paymentselleraccount",
            constraint=models.UniqueConstraint(
                fields=("source_type", "source_id"),
                name="uniq_payment_seller_account_source",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentselleraccount",
            index=models.Index(
                fields=["account_type", "status"],
                name="payments_pa_account_4b346b_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentselleraccount",
            index=models.Index(
                fields=["source_type", "source_id"],
                name="payments_pa_source__69b5ce_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(
                fields=["seller_account", "status", "completed_at"],
                name="payments_pa_seller__f0d1a2_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpayout",
            index=models.Index(
                fields=["seller_account", "status", "period_end"],
                name="payments_pa_seller__5c9d4d_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpayout",
            index=models.Index(fields=["paid_at"], name="payments_pa_paid_at_89f6bf_idx"),
        ),
    ]
