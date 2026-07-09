import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0031_course_instructor_assignment"),
    ]

    operations = [
        migrations.CreateModel(
            name="CourseInstructorAssignmentHistory",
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
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        unique=True,
                    ),
                ),
                (
                    "action",
                    models.CharField(
                        choices=[
                            ("ASSIGNED", "Przypisano instruktora"),
                            ("CHANGED", "Zmieniono instruktora"),
                            ("UNASSIGNED", "Usunięto przypisanie instruktora"),
                            ("NOTE_UPDATED", "Zaktualizowano notatkę przypisania"),
                        ],
                        max_length=20,
                    ),
                ),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "assigned_instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="new_instructor_assignment_history",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "changed_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="changed_course_instructor_assignments",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="instructor_assignment_history",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "previous_instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="previous_instructor_assignment_history",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="instructor_assignment_history",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="courseinstructorassignmenthistory",
            index=models.Index(
                fields=["enrollment", "-created_at"],
                name="course_instr_hist_enroll_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="courseinstructorassignmenthistory",
            index=models.Index(
                fields=["school", "-created_at"],
                name="course_instr_hist_school_idx",
            ),
        ),
    ]
