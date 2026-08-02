from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0022_lesson_reminder_unique"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="privacy_accepted_version",
            field=models.CharField(blank=True, default="", max_length=16),
        ),
        migrations.AddField(
            model_name="user",
            name="terms_accepted_version",
            field=models.CharField(blank=True, default="", max_length=16),
        ),
    ]
