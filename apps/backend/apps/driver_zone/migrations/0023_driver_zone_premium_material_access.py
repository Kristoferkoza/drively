from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0022_driver_zone_submission_changes_requested"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="is_premium_included",
            field=models.BooleanField(default=False),
        ),
    ]
