from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0051_drivinglesson_booked_slot"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="hours_forfeited",
            field=models.BooleanField(default=False),
        ),
    ]
