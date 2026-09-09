from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0110_school_lead_created_school"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoollead",
            name="marketing_consent_version",
            field=models.CharField(blank=True, default="", max_length=16),
        ),
    ]
