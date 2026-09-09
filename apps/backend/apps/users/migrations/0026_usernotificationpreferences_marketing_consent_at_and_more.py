from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0025_account_anonymisation"),
    ]

    operations = [
        migrations.AddField(
            model_name="usernotificationpreferences",
            name="marketing_consent_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="usernotificationpreferences",
            name="marketing_consent_version",
            field=models.CharField(blank=True, default="", max_length=16),
        ),
        migrations.AddField(
            model_name="usernotificationpreferences",
            name="marketing_consent_withdrawn_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
