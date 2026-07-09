# Generated for Drively Driver Zone legal update notifications.

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0014_driver_zone_job_alert_notifications"),
    ]

    operations = [
        migrations.AlterField(
            model_name="usernotification",
            name="type",
            field=models.CharField(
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
                    ("payment_status", "Status płatności"),
                    ("payment_refund", "Zwrot płatności"),
                    ("payment_subscription", "Subskrypcja płatnicza"),
                    ("payment_complaint", "Reklamacja płatności"),
                    ("driver_zone_submission", "Zgłoszenie w Strefie kierowcy"),
                    ("driver_zone_job_alert", "Alert ofert pracy"),
                    (
                        "driver_zone_legal_update",
                        "Aktualność prawna Strefy kierowcy",
                    ),
                    ("document_ready", "Dokument gotowy"),
                    ("announcement", "Ogłoszenie"),
                    ("system", "Systemowe"),
                ],
                default="system",
                max_length=40,
            ),
        ),
    ]
