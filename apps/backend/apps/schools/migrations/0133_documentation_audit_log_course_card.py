import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0132_review_author_avatar_url_fits_account"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="lessondocumentationauditlog",
            name="enrollment",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="documentation_audit_logs",
                to="schools.courseenrollment",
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
                    ("ENROLLMENT_CARD_VIEWED", "Odczytano kartę przeprowadzonych zajęć"),
                    ("INSTRUCTOR_SIGNED", "Podpis instruktora"),
                    ("STUDENT_SIGNATURE_CONFIRMED", "Potwierdzono podpis kursanta"),
                    ("LOCKED", "Zablokowano wpis oficjalny"),
                    ("OFFICIAL_ENTRY_DESTROYED", "Zniszczono kartę zajęć po okresie retencji"),
                    ("LESSON_SCHEDULED_BACKDATED", "Zapisano jazdę wsteczną"),
                ],
                max_length=48,
            ),
        ),
        migrations.AlterField(
            model_name="lessondocumentationauditlog",
            name="lesson",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="documentation_audit_logs",
                to="schools.drivinglesson",
            ),
        ),
        migrations.AddIndex(
            model_name="lessondocumentationauditlog",
            index=models.Index(
                fields=["school", "enrollment", "created_at"], name="les_doc_aud_school_enrol_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="lessondocumentationauditlog",
            constraint=models.CheckConstraint(
                condition=models.Q(
                    ("lesson__isnull", False), ("enrollment__isnull", False), _connector="OR"
                ),
                name="les_doc_aud_lesson_or_enrollment",
            ),
        ),
    ]
