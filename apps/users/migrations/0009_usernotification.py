# Generated manually for the demo notification seed.

import uuid

import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0008_user_login_event"),
    ]

    operations = [
        migrations.CreateModel(
            name="UserNotification",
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
                (
                    "uuid",
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                (
                    "type",
                    models.CharField(
                        choices=[
                            ("lesson_reminder", "Przypomnienie o jeździe"),
                            ("lesson_confirmed", "Jazda potwierdzona"),
                            ("lesson_rescheduled", "Zmiana terminu jazdy"),
                            ("lesson_cancelled", "Jazda odwołana"),
                            ("availability_request", "Prośba o dostępność"),
                            ("new_student_assigned", "Nowy kursant"),
                            ("requirement_missing", "Brak wymagania"),
                            ("deadline_reminder", "Przypomnienie o terminie"),
                            ("exam_scheduled", "Egzamin zaplanowany"),
                            ("exam_result", "Wynik egzaminu"),
                            ("payment_due", "Płatność wymagana"),
                            ("payment_overdue", "Płatność po terminie"),
                            ("document_ready", "Dokument gotowy"),
                            ("announcement", "Ogłoszenie"),
                            ("system", "Systemowe"),
                        ],
                        default="system",
                        max_length=40,
                    ),
                ),
                ("title", models.CharField(max_length=160)),
                ("message", models.TextField()),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("success", "Sukces"),
                            ("warning", "Ostrzeżenie"),
                            ("error", "Błąd"),
                            ("info", "Informacja"),
                        ],
                        default="info",
                        max_length=20,
                    ),
                ),
                (
                    "priority",
                    models.CharField(
                        choices=[
                            ("low", "Niski"),
                            ("medium", "Średni"),
                            ("high", "Wysoki"),
                        ],
                        default="medium",
                        max_length=20,
                    ),
                ),
                ("read_at", models.DateTimeField(blank=True, null=True)),
                ("school_name", models.CharField(blank=True, max_length=255)),
                ("action_url", models.CharField(blank=True, max_length=255)),
                ("action_label", models.CharField(blank=True, max_length=80)),
                (
                    "created_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="notifications",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name": "user notification",
                "verbose_name_plural": "user notifications",
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="usernotification",
            index=models.Index(
                fields=["user", "read_at", "-created_at"],
                name="user_notification_unread_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="usernotification",
            index=models.Index(
                fields=["user", "-created_at"],
                name="user_notif_user_time_idx",
            ),
        ),
    ]
