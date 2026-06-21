from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0033_driver_zone_career_goals"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzoneuserpreference",
            name="interested_in_job_offers",
            field=models.BooleanField(default=True),
        ),
    ]
