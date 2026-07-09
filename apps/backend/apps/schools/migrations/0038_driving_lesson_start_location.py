from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0037_driving_lesson_no_show"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="start_location",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="start_location_note",
            field=models.TextField(blank=True),
        ),
    ]
