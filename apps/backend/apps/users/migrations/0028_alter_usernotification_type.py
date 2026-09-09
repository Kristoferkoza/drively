from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0027_alter_usernotification_type"),
    ]

    operations = [
        migrations.AlterField(
            model_name="usernotification",
            name="type",
            field=models.CharField(
                choices=[
                    ("lesson_reminder", "Przypomnienie o jeździe"),
                    ("lesson_proposed", "Propozycja jazdy"),
                    ("lesson_confirmed", "Jazda potwierdzona"),
                    ("lesson_rescheduled", "Zmiana terminu jazdy"),
                    ("lesson_cancelled", "Jazda odwołana"),
                    ("lesson_proposal_expired", "Propozycja jazdy wygasła"),
                    ("availability_request", "Prośba o dostępność"),
                    ("instructor_assigned", "Instruktor przypisany"),
                    ("instructor_proposal", "Propozycja instruktora"),
                    ("instructor_proposal_response", "Odpowiedź na propozycję instruktora"),
                    ("new_student_assigned", "Nowy kursant"),
                    ("school_join_request_decided", "Decyzja w sprawie dołączenia do szkoły"),
                    ("requirement_missing", "Brak wymagania"),
                    ("deadline_reminder", "Przypomnienie o terminie"),
                    ("exam_scheduled", "Egzamin zaplanowany"),
                    ("exam_result", "Wynik egzaminu"),
                    ("exam_reassigned", "Egzamin zmienił kursanta"),
                    ("payment_due", "Płatność wymagana"),
                    ("payment_overdue", "Płatność po terminie"),
                    ("chat_message", "Nowa wiadomość"),
                    ("payment_status", "Status płatności"),
                    ("payment_refund", "Zwrot płatności"),
                    ("payment_subscription", "Subskrypcja płatnicza"),
                    ("payment_complaint", "Reklamacja płatności"),
                    ("driver_zone_submission", "Zgłoszenie w Strefie kierowcy"),
                    ("driver_zone_job_alert", "Alert ofert pracy"),
                    ("driver_zone_legal_update", "Aktualność prawna Strefy kierowcy"),
                    ("driver_zone_weekly_digest", "Tygodniowy przegląd Strefy kierowcy"),
                    ("school_weekly_report", "Tygodniowy raport szkoły"),
                    ("document_ready", "Dokument gotowy"),
                    ("announcement", "Ogłoszenie"),
                    ("system", "Systemowe"),
                ],
                default="system",
                max_length=40,
            ),
        ),
    ]
