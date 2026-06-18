import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0012_course_documents_module"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CourseExam",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "kind",
                    models.CharField(
                        choices=[("INTERNAL", "Egzamin wewnętrzny"), ("STATE", "Egzamin WORD")],
                        default="INTERNAL",
                        max_length=20,
                    ),
                ),
                (
                    "type",
                    models.CharField(
                        choices=[("THEORY", "Teoretyczny"), ("PRACTICAL", "Praktyczny")],
                        max_length=20,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("SCHEDULED", "Zaplanowany"),
                            ("PASSED", "Zdany"),
                            ("FAILED", "Niezdany"),
                            ("CANCELLED", "Odwołany"),
                        ],
                        default="SCHEDULED",
                        max_length=20,
                    ),
                ),
                ("scheduled_at", models.DateTimeField(blank=True, null=True)),
                ("theory_points", models.PositiveSmallIntegerField(blank=True, null=True)),
                ("practice_passed", models.BooleanField(blank=True, null=True)),
                ("result_note", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_course_exams",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="exams",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="course_exams",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "updated_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="updated_course_exams",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("scheduled_at", "created_at", "id"),
            },
        ),
        migrations.AddConstraint(
            model_name="courseexam",
            constraint=models.CheckConstraint(
                condition=(
                    models.Q(("theory_points__isnull", True))
                    | (models.Q(("theory_points__gte", 0)) & models.Q(("theory_points__lte", 74)))
                ),
                name="course_exam_theory_points_range",
            ),
        ),
        migrations.AddIndex(
            model_name="courseexam",
            index=models.Index(
                fields=["school", "kind", "type", "status"], name="course_exam_school_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="courseexam",
            index=models.Index(
                fields=["enrollment", "kind", "type"], name="course_exam_enroll_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="courseexam",
            index=models.Index(fields=["scheduled_at"], name="course_exam_scheduled_idx"),
        ),
    ]
