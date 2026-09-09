import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0117_lessonentryamendment_practice_done_synced_at"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="scheduled_backdated_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="scheduled_backdated_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="scheduled_backdated_driving_lessons",
                to=settings.AUTH_USER_MODEL,
            ),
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
                    ("OFFICIAL_ENTRY_DESTROYED", "Zniszczono kartę zajęć po okresie retencji"),
                    ("LESSON_SCHEDULED_BACKDATED", "Zapisano jazdę wsteczną"),
                ],
                max_length=48,
            ),
        ),
    ]
