import uuid

import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0010_payment_refunds"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentCheckoutConsent",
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
                    "consent_type",
                    models.CharField(
                        choices=[
                            (
                                "TERMS_AND_CONDITIONS",
                                "Regulamin i polityka prywatności",
                            ),
                            ("DIGITAL_CONTENT_ACCESS", "Dostęp do treści cyfrowych"),
                            ("REFUND_POLICY", "Polityka odstąpienia i zwrotów"),
                            (
                                "SUBSCRIPTION_RENEWAL",
                                "Automatyczne odnowienie subskrypcji",
                            ),
                        ],
                        max_length=40,
                    ),
                ),
                ("version", models.CharField(max_length=32)),
                ("label", models.CharField(max_length=160)),
                ("statement", models.TextField()),
                (
                    "accepted_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                ("ip_address", models.GenericIPAddressField(blank=True, null=True)),
                ("user_agent", models.CharField(blank=True, max_length=255)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="consents",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
            ],
            options={
                "ordering": ("consent_type", "version"),
            },
        ),
        migrations.AddConstraint(
            model_name="paymentcheckoutconsent",
            constraint=models.UniqueConstraint(
                fields=("checkout_session", "consent_type", "version"),
                name="uniq_payment_checkout_consent_version",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutconsent",
            index=models.Index(
                fields=["checkout_session", "consent_type"],
                name="payments_pa_checko_65f4bc_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcheckoutconsent",
            index=models.Index(
                fields=["consent_type", "accepted_at"],
                name="payments_pa_consent_772128_idx",
            ),
        ),
    ]
