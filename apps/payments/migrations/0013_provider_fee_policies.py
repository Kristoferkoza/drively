import uuid
from decimal import ROUND_HALF_UP, Decimal

import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models

DEFAULT_PROVIDER_FEE_POLICY_CODE = "demo-provider-fee-default"
DEFAULT_PROVIDER_FEE_RATE = Decimal("1.20")


def calculate_fee(amount, rate):
    return int(
        (Decimal(amount or 0) * rate / Decimal("100")).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP,
        )
    )


def policy_snapshot(policy):
    return {
        "policyCode": policy.code,
        "policyName": policy.name,
        "provider": policy.provider,
        "rate": str(policy.rate),
        "fixedFeeAmount": policy.fixed_fee_amount,
        "minFeeAmount": policy.min_fee_amount,
        "maxFeeAmount": policy.max_fee_amount,
    }


def seed_provider_fee_policy(apps, schema_editor):
    PaymentProviderFeePolicy = apps.get_model("payments", "PaymentProviderFeePolicy")
    PaymentProviderFeePolicy.objects.update_or_create(
        code=DEFAULT_PROVIDER_FEE_POLICY_CODE,
        defaults={
            "name": "Domyślna opłata operatora demo",
            "provider": "DEMO",
            "rate": DEFAULT_PROVIDER_FEE_RATE,
            "fixed_fee_amount": 0,
            "min_fee_amount": 0,
            "max_fee_amount": None,
            "currency": "PLN",
            "priority": 100,
            "is_active": True,
            "metadata": {
                "description": (
                    "Techniczny snapshot opłaty operatora. Nie jest prowizją Drively "
                    "i nie zmienia kwoty brutto płaconej przez użytkownika."
                ),
            },
        },
    )


def backfill_provider_fee_snapshots(apps, schema_editor):
    PaymentCheckoutSession = apps.get_model("payments", "PaymentCheckoutSession")
    PaymentOrder = apps.get_model("payments", "PaymentOrder")
    PaymentProviderFeePolicy = apps.get_model("payments", "PaymentProviderFeePolicy")
    PaymentRefund = apps.get_model("payments", "PaymentRefund")
    PaymentTransaction = apps.get_model("payments", "PaymentTransaction")

    policy = PaymentProviderFeePolicy.objects.get(code=DEFAULT_PROVIDER_FEE_POLICY_CODE)
    snapshot = policy_snapshot(policy)

    for session in PaymentCheckoutSession.objects.all().iterator():
        provider_fee_amount = calculate_fee(session.amount, DEFAULT_PROVIDER_FEE_RATE)
        session.provider_fee_policy_id = policy.id
        session.provider_fee_policy_snapshot = snapshot
        session.provider_fee_amount = provider_fee_amount
        session.save(
            update_fields=(
                "provider_fee_policy",
                "provider_fee_policy_snapshot",
                "provider_fee_amount",
            )
        )

        PaymentOrder.objects.filter(checkout_session_id=session.id).update(
            provider_fee_amount=provider_fee_amount,
        )
        PaymentTransaction.objects.filter(checkout_session_id=session.id).update(
            provider_fee_amount=provider_fee_amount,
        )

        for refund in PaymentRefund.objects.filter(checkout_session_id=session.id):
            if not session.amount:
                refund_provider_fee_amount = 0
            else:
                refund_provider_fee_amount = int(
                    (
                        Decimal(provider_fee_amount)
                        * Decimal(refund.amount or 0)
                        / Decimal(session.amount)
                    ).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
                )
            refund.provider_fee_amount = refund_provider_fee_amount
            refund.save(update_fields=("provider_fee_amount",))


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0012_demo_webhook_event_types"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentProviderFeePolicy",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.SlugField(max_length=120, unique=True)),
                ("name", models.CharField(max_length=160)),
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
                    "product_type",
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
                ("rate", models.DecimalField(decimal_places=2, default=0, max_digits=5)),
                ("fixed_fee_amount", models.PositiveIntegerField(default=0)),
                ("min_fee_amount", models.PositiveIntegerField(default=0)),
                ("max_fee_amount", models.PositiveIntegerField(blank=True, null=True)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("priority", models.PositiveSmallIntegerField(default=100)),
                ("starts_at", models.DateTimeField(default=django.utils.timezone.now)),
                ("ends_at", models.DateTimeField(blank=True, null=True)),
                ("is_active", models.BooleanField(default=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("-priority", "code"),
                "indexes": [
                    models.Index(
                        fields=["provider", "is_active", "priority"],
                        name="payments_pa_provider_4bd9e0_idx",
                    ),
                    models.Index(
                        fields=["product_type", "is_active", "priority"],
                        name="payments_pa_product_b0ff5f_idx",
                    ),
                    models.Index(
                        fields=["source_type", "source_id", "is_active"],
                        name="payments_pa_source__4a33c0_idx",
                    ),
                    models.Index(
                        fields=["starts_at", "ends_at"], name="payments_pa_starts__ea411e_idx"
                    ),
                ],
            },
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="provider_fee_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="provider_fee_policy",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="checkout_sessions",
                to="payments.paymentproviderfeepolicy",
            ),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="provider_fee_policy_snapshot",
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddField(
            model_name="paymentorder",
            name="provider_fee_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="paymentrefund",
            name="provider_fee_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="paymenttransaction",
            name="provider_fee_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.RunPython(seed_provider_fee_policy, migrations.RunPython.noop),
        migrations.RunPython(backfill_provider_fee_snapshots, migrations.RunPython.noop),
    ]
