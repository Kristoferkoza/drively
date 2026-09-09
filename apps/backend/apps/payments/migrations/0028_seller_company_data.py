from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0027_provider_seam_przelewy24"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentselleraccount",
            name="bank_account",
            field=models.CharField(blank=True, max_length=28),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="company_data_submitted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="registry_id",
            field=models.CharField(blank=True, max_length=14),
        ),
        migrations.AddField(
            model_name="paymentselleraccount",
            name="tax_id",
            field=models.CharField(blank=True, max_length=10),
        ),
    ]
