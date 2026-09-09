from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0024_school_weekly_report_notification"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="anonymized_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
