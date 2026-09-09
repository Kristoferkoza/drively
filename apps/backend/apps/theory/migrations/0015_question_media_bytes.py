from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0014_backfill_content_hash"),
    ]

    operations = [
        migrations.AddField(
            model_name="question",
            name="media_bytes",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
