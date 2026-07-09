# Generated for Drively marketplace split settlement model.

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0003_seller_accounts_and_payouts"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentselleraccount",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="provider_account_id",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="onboarding_status",
            field=models.CharField(
                choices=[
                    ("NOT_STARTED", "Nie rozpoczęto"),
                    ("PENDING", "W toku"),
                    ("ACTIVE", "Aktywny"),
                    ("RESTRICTED", "Ograniczony"),
                ],
                default="ACTIVE",
                max_length=24,
            ),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="settlement_model",
            field=models.CharField(
                choices=[
                    ("PROVIDER_SPLIT", "Split payment u operatora"),
                    ("PLATFORM_DIRECT", "Sprzedaż własna Drively"),
                ],
                default="PROVIDER_SPLIT",
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="payouts_managed_by_provider",
            field=models.BooleanField(default=True),
        ),
    ]
