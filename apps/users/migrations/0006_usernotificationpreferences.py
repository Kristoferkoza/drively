from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0005_merge_user_0004_migrations"),
    ]

    operations = [
        migrations.CreateModel(
            name="UserNotificationPreferences",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("email", models.BooleanField(default=True)),
                ("push", models.BooleanField(default=True)),
                ("sms", models.BooleanField(default=False)),
                ("lesson_reminders", models.BooleanField(default=True)),
                ("exam_reminders", models.BooleanField(default=True)),
                ("progress_updates", models.BooleanField(default=True)),
                ("marketing", models.BooleanField(default=False)),
                ("show_learning_section", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="notification_preferences",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name": "user notification preferences",
                "verbose_name_plural": "user notification preferences",
            },
        ),
    ]
