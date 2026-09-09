from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0064_backfill_resource_branches"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="is_instructor",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="is_manager",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="is_office",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="is_owner",
            field=models.BooleanField(default=False),
        ),
    ]
