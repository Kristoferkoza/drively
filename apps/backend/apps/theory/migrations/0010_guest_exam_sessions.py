# Generated manually for guest theory exam sessions.

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0009_examsession_language"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name="examsession",
            name="user",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="theory_exam_sessions",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="examsession",
            name="access_mode",
            field=models.CharField(
                choices=[
                    ("user", "Zalogowany użytkownik"),
                    ("guest-free", "Anonimowy egzamin próbny"),
                ],
                default="user",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="examsession",
            name="guest_key_hash",
            field=models.CharField(blank=True, db_index=True, max_length=64),
        ),
        migrations.AddField(
            model_name="examsession",
            name="started_local_date",
            field=models.DateField(blank=True, db_index=True, null=True),
        ),
        migrations.AddIndex(
            model_name="examsession",
            index=models.Index(
                fields=["access_mode", "guest_key_hash", "started_local_date"],
                name="theory_exam_access__d4e3a2_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="examsession",
            constraint=models.UniqueConstraint(
                condition=models.Q(("access_mode", "guest-free")),
                fields=("guest_key_hash", "started_local_date"),
                name="unique_guest_theory_exam_per_day",
            ),
        ),
    ]
