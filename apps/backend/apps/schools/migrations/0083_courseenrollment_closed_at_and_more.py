import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0082_courseexam_course_scope_courseexam_examiner_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="closed_course_enrollments",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_practice_hours",
            field=models.DecimalField(blank=True, decimal_places=2, max_digits=6, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closed_theory_hours",
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closure_note",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="closure_reason",
            field=models.CharField(
                blank=True,
                choices=[
                    ("COMPLETED", "Szkolenie ukończone"),
                    ("INTERRUPTED", "Szkolenie przerwane"),
                ],
                max_length=20,
            ),
        ),
    ]
