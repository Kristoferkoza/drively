from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0039_alter_paymentproviderevent_event_type"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="onboarding_status",
            field=models.CharField(
                choices=[
                    ("NOT_STARTED", "Nie rozpoczęto"),
                    ("PENDING", "W toku"),
                    ("ACTIVE", "Aktywny"),
                    ("RESTRICTED", "Ograniczony"),
                ],
                default="NOT_STARTED",
                max_length=24,
            ),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="status",
            field=models.CharField(
                choices=[
                    ("ACTIVE", "Aktywne"),
                    ("NEEDS_VERIFICATION", "Wymaga weryfikacji"),
                    ("DISABLED", "Wyłączone"),
                ],
                default="NEEDS_VERIFICATION",
                max_length=24,
            ),
        ),
    ]
