from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0070_merge_20260721_0325"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="data_source_url",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="data_verified_at",
            field=models.DateField(blank=True, null=True),
        ),
    ]
