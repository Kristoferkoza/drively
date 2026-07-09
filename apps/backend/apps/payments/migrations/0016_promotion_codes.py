import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models
from django.utils import timezone


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0015_manual_entitlement_grants"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentPromotionCode",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.CharField(max_length=40, unique=True)),
                ("name", models.CharField(max_length=160)),
                ("description", models.TextField(blank=True)),
                (
                    "discount_type",
                    models.CharField(
                        choices=[
                            ("NONE", "Bez rabatu"),
                            ("PERCENTAGE", "Rabat procentowy"),
                            ("FIXED_AMOUNT", "Rabat kwotowy"),
                        ],
                        default="NONE",
                        max_length=20,
                    ),
                ),
                (
                    "discount_percent",
                    models.DecimalField(decimal_places=2, default=0, max_digits=5),
                ),
                ("discount_amount", models.PositiveIntegerField(default=0)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("minimum_amount", models.PositiveIntegerField(default=0)),
                ("requires_purchase", models.BooleanField(default=True)),
                (
                    "applies_to_product_type",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("COURSE_ENROLLMENT", "Zapis na kurs"),
                            ("THEORY_ACCESS", "Dostęp do teorii"),
                            ("PREMIUM_ACCESS", "Premium Drively"),
                            ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                        ],
                        max_length=40,
                    ),
                ),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                ("bonus_entitlement_code", models.CharField(blank=True, max_length=160)),
                ("bonus_entitlement_label", models.CharField(blank=True, max_length=160)),
                ("bonus_duration_days", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("max_redemptions", models.PositiveIntegerField(blank=True, null=True)),
                ("max_redemptions_per_user", models.PositiveSmallIntegerField(default=1)),
                ("redeemed_count", models.PositiveIntegerField(default=0)),
                ("starts_at", models.DateTimeField(default=timezone.now)),
                ("ends_at", models.DateTimeField(blank=True, null=True)),
                ("is_active", models.BooleanField(default=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "applies_to_price",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="promotion_codes",
                        to="payments.paymentprice",
                    ),
                ),
                (
                    "applies_to_product",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="promotion_codes",
                        to="payments.paymentproduct",
                    ),
                ),
                (
                    "bonus_product",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="bonus_promotion_codes",
                        to="payments.paymentproduct",
                    ),
                ),
            ],
            options={
                "ordering": ("code",),
            },
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="promotion_code",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="checkout_sessions",
                to="payments.paymentpromotioncode",
            ),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="promotion_code_snapshot",
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="promotion_discount_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.CreateModel(
            name="PaymentPromotionRedemption",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("APPLIED", "Zastosowany"),
                            ("REDEEMED", "Zrealizowany"),
                            ("CANCELLED", "Anulowany"),
                        ],
                        default="APPLIED",
                        max_length=20,
                    ),
                ),
                ("original_amount", models.PositiveIntegerField(default=0)),
                ("discount_amount", models.PositiveIntegerField(default=0)),
                ("final_amount", models.PositiveIntegerField(default=0)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                ("redeemed_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "bonus_entitlement",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="promotion_redemptions",
                        to="payments.paymententitlement",
                    ),
                ),
                (
                    "checkout_session",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="promotion_redemptions",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "promotion_code",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="redemptions",
                        to="payments.paymentpromotioncode",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_promotion_redemptions",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(fields=["code", "is_active"], name="payments_pa_code_277c23_idx"),
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(
                fields=["applies_to_product_type", "is_active"],
                name="payments_pa_applies_8ebd0a_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(
                fields=["applies_to_product", "is_active"], name="payments_pa_applies_971beb_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(
                fields=["applies_to_price", "is_active"], name="payments_pa_applies_2f0d7e_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(
                fields=["source_type", "source_id", "is_active"],
                name="payments_pa_source__58d0e8_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotioncode",
            index=models.Index(
                fields=["starts_at", "ends_at"], name="payments_pa_starts__5875ee_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(
                fields=["promotion_code", "status"], name="payments_pa_promoti_9e2b8d_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotionredemption",
            index=models.Index(
                fields=["promotion_code", "status"], name="payments_pa_promoti_d9f52e_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotionredemption",
            index=models.Index(
                fields=["user", "created_at"], name="payments_pa_user_id_04eb71_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotionredemption",
            index=models.Index(
                fields=["checkout_session", "status"], name="payments_pa_checkou_9f72e2_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentpromotionredemption",
            index=models.Index(
                fields=["source_type", "source_id"], name="payments_pa_source__280c1d_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="paymentpromotionredemption",
            constraint=models.UniqueConstraint(
                condition=models.Q(checkout_session__isnull=False),
                fields=("promotion_code", "checkout_session"),
                name="uniq_payment_promotion_checkout_redemption",
            ),
        ),
    ]
