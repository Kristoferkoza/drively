# Generated for Drively central payments MVP.

import uuid

import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models

CATALOG = [
    {
        "code": "theory-access",
        "name": "Nauka teorii",
        "description": "Pełny dostęp do modułu teorii, ćwiczeń, powtórek i historii nauki.",
        "product_type": "THEORY_ACCESS",
        "access_mode": "SUBSCRIPTION",
        "prices": [
            ("theory-14-days", "2 tygodnie", 29, "TWO_WEEKS", 14, "0.00", 10),
            ("theory-monthly", "Miesiąc", 49, "MONTHLY", 30, "0.00", 20),
            ("theory-quarterly", "3 miesiące", 119, "QUARTERLY", 90, "0.00", 30),
            ("theory-yearly", "Rok", 299, "YEARLY", 365, "0.00", 40),
        ],
    },
    {
        "code": "drively-premium",
        "name": "Drively Premium",
        "description": "Pełny dostęp do teorii oraz materiałów premium dostępnych przez Drively.",
        "product_type": "PREMIUM_ACCESS",
        "access_mode": "SUBSCRIPTION",
        "prices": [
            ("premium-monthly", "Premium miesięcznie", 79, "MONTHLY", 30, "0.00", 10),
            ("premium-yearly", "Premium rocznie", 499, "YEARLY", 365, "0.00", 20),
        ],
    },
    {
        "code": "course-enrollment",
        "name": "Zapis na kurs prawa jazdy",
        "description": "Jednorazowa płatność za zapis na kurs w szkole jazdy.",
        "product_type": "COURSE_ENROLLMENT",
        "access_mode": "ONE_TIME",
        "prices": [],
    },
    {
        "code": "driver-zone-material-lifetime",
        "name": "Materiał edukacyjny premium",
        "description": "Jednorazowy zakup materiału edukacyjnego w Strefie kierowcy.",
        "product_type": "DRIVER_ZONE_MATERIAL",
        "access_mode": "LIFETIME",
        "prices": [],
    },
]


def seed_payment_catalog(apps, schema_editor):
    PaymentProduct = apps.get_model("payments", "PaymentProduct")
    PaymentPrice = apps.get_model("payments", "PaymentPrice")

    for item in CATALOG:
        product, _created = PaymentProduct.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "description": item["description"],
                "product_type": item["product_type"],
                "access_mode": item["access_mode"],
                "is_active": True,
            },
        )
        for code, label, amount, period, duration_days, commission_rate, sort_order in item[
            "prices"
        ]:
            PaymentPrice.objects.update_or_create(
                code=code,
                defaults={
                    "product": product,
                    "label": label,
                    "amount": amount,
                    "currency": "PLN",
                    "billing_period": period,
                    "duration_days": duration_days,
                    "platform_commission_rate": commission_rate,
                    "is_active": True,
                    "sort_order": sort_order,
                },
            )


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentProduct",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.SlugField(max_length=100, unique=True)),
                ("name", models.CharField(max_length=160)),
                ("description", models.TextField(blank=True)),
                (
                    "product_type",
                    models.CharField(
                        choices=[
                            ("COURSE_ENROLLMENT", "Zapis na kurs"),
                            ("THEORY_ACCESS", "Dostęp do teorii"),
                            ("PREMIUM_ACCESS", "Premium Drively"),
                            ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                        ],
                        max_length=40,
                    ),
                ),
                (
                    "access_mode",
                    models.CharField(
                        choices=[
                            ("ONE_TIME", "Jednorazowo"),
                            ("LIFETIME", "Dożywotni dostęp"),
                            ("SUBSCRIPTION", "Subskrypcja"),
                        ],
                        max_length=20,
                    ),
                ),
                ("is_active", models.BooleanField(default=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ("product_type", "name")},
        ),
        migrations.CreateModel(
            name="PaymentPrice",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.SlugField(max_length=120, unique=True)),
                ("label", models.CharField(max_length=120)),
                ("amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                (
                    "billing_period",
                    models.CharField(
                        choices=[
                            ("ONE_TIME", "Jednorazowo"),
                            ("TWO_WEEKS", "2 tygodnie"),
                            ("MONTHLY", "Miesięcznie"),
                            ("QUARTERLY", "Kwartalnie"),
                            ("YEARLY", "Rocznie"),
                        ],
                        default="ONE_TIME",
                        max_length=20,
                    ),
                ),
                ("duration_days", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("platform_commission_rate", models.DecimalField(decimal_places=2, max_digits=5)),
                ("is_active", models.BooleanField(default=True)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "product",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="prices",
                        to="payments.paymentproduct",
                    ),
                ),
            ],
            options={"ordering": ("product__product_type", "sort_order", "amount")},
        ),
        migrations.CreateModel(
            name="PaymentCheckoutSession",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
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
                ("provider_reference", models.CharField(max_length=80, unique=True)),
                (
                    "scenario",
                    models.CharField(
                        choices=[("success", "Sukces"), ("failure", "Odrzucona")],
                        default="success",
                        max_length=20,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Oczekuje"),
                            ("SUCCEEDED", "Opłacona"),
                            ("FAILED", "Odrzucona"),
                            ("CANCELLED", "Anulowana"),
                        ],
                        default="PENDING",
                        max_length=20,
                    ),
                ),
                ("amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("platform_fee_amount", models.PositiveIntegerField(default=0)),
                ("seller_amount", models.PositiveIntegerField(default=0)),
                ("platform_commission_rate", models.DecimalField(decimal_places=2, max_digits=5)),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                ("source_label", models.CharField(blank=True, max_length=180)),
                ("access_granted", models.BooleanField(default=False)),
                ("failure_reason", models.CharField(blank=True, max_length=255)),
                ("completed_at", models.DateTimeField(blank=True, null=True)),
                ("expires_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "price",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="checkout_sessions",
                        to="payments.paymentprice",
                    ),
                ),
                (
                    "product",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="checkout_sessions",
                        to="payments.paymentproduct",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_checkout_sessions",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={"ordering": ("-created_at",)},
        ),
        migrations.CreateModel(
            name="PaymentEntitlement",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.CharField(max_length=160)),
                ("label", models.CharField(max_length=160)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("ACTIVE", "Aktywne"),
                            ("EXPIRED", "Wygasłe"),
                            ("REVOKED", "Cofnięte"),
                        ],
                        default="ACTIVE",
                        max_length=20,
                    ),
                ),
                ("starts_at", models.DateTimeField(default=django.utils.timezone.now)),
                ("expires_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="entitlements",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "product",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="entitlements",
                        to="payments.paymentproduct",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_entitlements",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={"ordering": ("-created_at",)},
        ),
        migrations.AddIndex(
            model_name="paymentproduct",
            index=models.Index(
                fields=["product_type", "is_active"], name="payments_pa_product__02103a_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentproduct",
            index=models.Index(
                fields=["access_mode", "is_active"], name="payments_pa_access__3b6813_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentprice",
            index=models.Index(
                fields=["product", "is_active"], name="payments_pa_product__c65c46_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentprice",
            index=models.Index(
                fields=["billing_period", "is_active"], name="payments_pa_billing_7bf601_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(
                fields=["user", "status", "created_at"], name="payments_pa_user_id_2fbb08_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(fields=["product", "status"], name="payments_pa_product_08d27d_idx"),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(
                fields=["source_type", "source_id"], name="payments_pa_source__beccaf_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutsession",
            index=models.Index(fields=["completed_at"], name="payments_pa_complet_3817bb_idx"),
        ),
        migrations.AddIndex(
            model_name="paymententitlement",
            index=models.Index(
                fields=["user", "code", "status"], name="payments_pa_user_id_eb85e0_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="paymententitlement",
            index=models.Index(fields=["expires_at"], name="payments_pa_expires_4d7770_idx"),
        ),
        migrations.AddConstraint(
            model_name="paymententitlement",
            constraint=models.UniqueConstraint(
                fields=("user", "code", "checkout_session"), name="uniq_payment_entitlement_source"
            ),
        ),
        migrations.RunPython(seed_payment_catalog, migrations.RunPython.noop),
    ]
