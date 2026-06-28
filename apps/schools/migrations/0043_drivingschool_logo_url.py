from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0042_staff_preferred_lesson_duration"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="logo_url",
            field=models.URLField(blank=True),
        ),
    ]
