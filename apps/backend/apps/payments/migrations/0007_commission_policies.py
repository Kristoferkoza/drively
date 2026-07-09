# Generated for Drively commission policy snapshots.

import uuid

import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models

COMMISSION_POLICIES = [
    (
        "course-enrollment-default",
        "Domyślna prowizja Drively od kursu",
        "COURSE_ENROLLMENT",
        "1.50",
        "Standardowa prowizja 1,5% od zapisów na kursy.",
    ),
    (
        "driver-zone-material-default",
        "Domyślna prowizja Drively od materiału autora",
        "DRIVER_ZONE_MATERIAL",
        "10.00",
        "Standardowa prowizja 10% od materiałów edukacyjnych autorów.",
    ),
    (
        "theory-access-platform",
        "Sprzedaż własna Drively - teoria",
        "THEORY_ACCESS",
        "0.00",
        "Plan teorii jest sprzedażą własną Drively, bez zewnętrznego sprzedającego.",
    ),
    (
        "premium-access-platform",
        "Sprzedaż własna Drively - premium",
        "PREMIUM_ACCESS",
        "0.00",
        "Premium jest sprzedażą własną Drively, bez zewnętrznego sprzedającego.",
    ),
]


def seed_commission_policies(apps, schema_editor):
    PaymentCommissionPolicy = apps.get_model("payments", "PaymentCommissionPolicy")
    for code, name, product_type, rate, description in COMMISSION_POLICIES:
        PaymentCommissionPolicy.objects.update_or_create(
            code=code,
            defaults={
                "name": name,
                "product_type": product_type,
                "source_type": "",
                "source_id": "",
                "rate": rate,
                "fixed_fee_amount": 0,
                "min_fee_amount": 0,
                "max_fee_amount": None,
                "currency": "PLN",
                "priority": 100,
                "is_active": True,
                "metadata": {"description": description},
            },
        )


def attach_commission_policy_snapshots(apps, schema_editor):
    PaymentCheckoutSession = apps.get_model("payments", "PaymentCheckoutSession")
    PaymentCommissionPolicy = apps.get_model("payments", "PaymentCommissionPolicy")
    policies_by_product_type = {
        policy.product_type: policy
        for policy in PaymentCommissionPolicy.objects.filter(is_active=True)
    }
    for session in PaymentCheckoutSession.objects.select_related("product"):
        policy = policies_by_product_type.get(session.product.product_type)
        if policy is None:
            continue
        session.commission_policy = policy
        session.commission_policy_snapshot = {
            "policyCode": policy.code,
            "policyName": policy.name,
            "rate": str(policy.rate),
            "fixedFeeAmount": policy.fixed_fee_amount,
            "minFeeAmount": policy.min_fee_amount,
            "maxFeeAmount": policy.max_fee_amount,
        }
        session.save(
            update_fields=(
                "commission_policy",
                "commission_policy_snapshot",
                "updated_at",
            )
        )


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0006_checkout_idempotency_provider_events"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentCommissionPolicy",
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
                ("code", models.SlugField(max_length=120, unique=True)),
                ("name", models.CharField(max_length=160)),
                (
                    "product_type",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("COURSE_ENROLLMENT", "Zapis na kurs"),
                            ("THEORY_ACCESS", "Dostęp do teorii"),
                            ("PREMIUM_ACCESS", "Premium Drively"),
                            (
                                "DRIVER_ZONE_MATERIAL",
                                "Materiał w Strefie kierowcy",
                            ),
                        ],
                        max_length=40,
                    ),
                ),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                (
                    "rate",
                    models.DecimalField(decimal_places=2, default=0, max_digits=5),
                ),
                ("fixed_fee_amount", models.PositiveIntegerField(default=0)),
                ("min_fee_amount", models.PositiveIntegerField(default=0)),
                (
                    "max_fee_amount",
                    models.PositiveIntegerField(blank=True, null=True),
                ),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("priority", models.PositiveSmallIntegerField(default=100)),
                (
                    "starts_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                ("ends_at", models.DateTimeField(blank=True, null=True)),
                ("is_active", models.BooleanField(default=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("-priority", "code"),
            },
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="commission_policy",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="checkout_sessions",
                to="payments.paymentcommissionpolicy",
            ),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="commission_policy_snapshot",
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddIndex(
            model_name="paymentcommissionpolicy",
            index=models.Index(
                fields=["product_type", "is_active", "priority"],
                name="payments_co_product_132344_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcommissionpolicy",
            index=models.Index(
                fields=["source_type", "source_id", "is_active"],
                name="payments_co_source__1e236b_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcommissionpolicy",
            index=models.Index(
                fields=["starts_at", "ends_at"],
                name="payments_co_starts__306d56_idx",
            ),
        ),
        migrations.RunPython(seed_commission_policies, migrations.RunPython.noop),
        migrations.RunPython(attach_commission_policy_snapshots, migrations.RunPython.noop),
    ]
