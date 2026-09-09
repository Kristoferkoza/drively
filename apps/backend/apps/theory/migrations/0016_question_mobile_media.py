from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0015_question_media_bytes"),
    ]

    operations = [
        migrations.AddField(
            model_name="question",
            name="mobile_media_bytes",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="question",
            name="mobile_media_url",
            field=models.URLField(blank=True),
        ),
    ]
