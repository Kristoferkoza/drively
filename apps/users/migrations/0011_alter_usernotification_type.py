# Generated for Drively payment complaint notifications.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0010_usernotificationdelivery"),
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
                    ("payment_complaint", "Reklamacja płatności"),
                    ("document_ready", "Dokument gotowy"),
                    ("announcement", "Ogłoszenie"),
                    ("system", "Systemowe"),
                ],
                default="system",
                max_length=40,
            ),
        ),
    ]
