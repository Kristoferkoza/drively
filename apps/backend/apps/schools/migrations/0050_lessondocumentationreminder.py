import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0049_drivingschool_documentation_escalation_hours_and_more"),
        ("users", "0019_social_oauth"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="LessonDocumentationReminder",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "level",
                    models.CharField(
                        choices=[
                            ("INSTRUCTOR_NUDGE", "Przypomnienie po lekcji"),
                            ("INSTRUCTOR_OVERDUE", "Przypomnienie po terminie"),
                            ("MANAGER_ESCALATION", "Eskalacja do kierownika"),
                        ],
                        max_length=32,
                    ),
                ),
                ("sent_at", models.DateTimeField(auto_now_add=True)),
                (
                    "notification",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="lesson_documentation_reminders",
                        to="users.usernotification",
                    ),
                ),
                (
                    "official_entry",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="reminders",
                        to="schools.lessonofficialentry",
                    ),
                ),
                (
                    "recipient",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="lesson_documentation_reminders",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-sent_at", "-id"),
                "constraints": [
                    models.UniqueConstraint(
                        fields=("official_entry", "level", "recipient"),
                        name="uniq_lesson_doc_reminder_entry_level_recipient",
                    )
                ],
            },
        ),
    ]
