import uuid

import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0001_initial"),
        ("schools", "0005_school_staff_join_requests"),
    ]

    operations = [
        migrations.CreateModel(
            name="DrivingLesson",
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
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("SCHEDULED", "Zaplanowana"),
                            ("COMPLETED", "Zakończona"),
                            ("CANCELLED", "Odwołana"),
                        ],
                        default="SCHEDULED",
                        max_length=20,
                    ),
                ),
                ("starts_at", models.DateTimeField()),
                ("ends_at", models.DateTimeField()),
                (
                    "practice_units",
                    models.PositiveSmallIntegerField(
                        default=1,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(10),
                        ],
                    ),
                ),
                ("cancellation_reason", models.CharField(blank=True, max_length=255)),
                ("completed_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="driving_lessons",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driving_lessons",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="driving_lessons",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driving_lessons",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "vehicle",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="driving_lessons",
                        to="schools.schoolvehicle",
                    ),
                ),
            ],
            options={
                "ordering": ("starts_at", "id"),
                "indexes": [
                    models.Index(
                        fields=["enrollment", "status"],
                        name="schools_dri_enrollm_d3033f_idx",
                    ),
                    models.Index(
                        fields=["school", "status", "starts_at"],
                        name="schools_dri_school__24d25b_idx",
                    ),
                    models.Index(
                        fields=["instructor", "status", "starts_at"],
                        name="schools_dri_instruc_f5dcdb_idx",
                    ),
                    models.Index(
                        fields=["vehicle", "starts_at"],
                        name="schools_dri_vehicle_a8f832_idx",
                    ),
                ],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(("ends_at__gt", models.F("starts_at"))),
                        name="driving_lesson_end_after_start",
                    ),
                ],
            },
        ),
    ]
