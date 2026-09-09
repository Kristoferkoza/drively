from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0021_alter_usernotification_type"),
    ]

    operations = [
        migrations.AddConstraint(
            model_name="usernotification",
            constraint=models.UniqueConstraint(
                condition=models.Q(("type", "lesson_reminder")),
                fields=("user", "type", "action_url"),
                name="uniq_lesson_reminder_per_lesson",
            ),
        ),
    ]
