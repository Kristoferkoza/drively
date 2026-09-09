from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0048_lesson_entry_amendment_resolution"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="documentation_escalation_hours",
            field=models.PositiveSmallIntegerField(default=168),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="documentation_reminder_hours",
            field=models.PositiveSmallIntegerField(default=72),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="documentation_workflow_enabled",
            field=models.BooleanField(default=True),
        ),
        migrations.AlterField(
            model_name="lessondocumentationauditlog",
            name="action",
            field=models.CharField(
                choices=[
                    ("VIEWED", "Wyświetlono dokumentację"),
                    ("OFFICIAL_ENTRY_UPDATED", "Zaktualizowano wpis oficjalny"),
                    ("TEACHING_NOTE_UPDATED", "Zaktualizowano notatkę instruktorską"),
                    ("AMENDMENT_REQUESTED", "Zgłoszono korektę wpisu"),
                    ("AMENDMENT_APPROVED", "Zatwierdzono korektę wpisu"),
                    ("AMENDMENT_REJECTED", "Odrzucono korektę wpisu"),
                    ("OFFICIAL_ENTRY_EXPORTED", "Wyeksportowano wpis oficjalny"),
                    ("INSTRUCTOR_SIGNED", "Podpis instruktora"),
                    ("STUDENT_SIGNATURE_CONFIRMED", "Potwierdzono podpis kursanta"),
                    ("LOCKED", "Zablokowano wpis oficjalny"),
                ],
                max_length=48,
            ),
        ),
    ]
