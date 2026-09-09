from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0085_instructor_hourly_rate"),
    ]

    operations = [
        migrations.AddField(
            model_name="courserequirementstatus",
            name="pkk_downloaded_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courserequirementstatus",
            name="pkk_returned_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
