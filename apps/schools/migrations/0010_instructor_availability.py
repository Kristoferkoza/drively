import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0009_driving_lesson_scheduling"),
    ]

    operations = [
        migrations.CreateModel(
            name="InstructorAvailabilitySlot",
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
                    "weekday",
                    models.PositiveSmallIntegerField(
                        blank=True,
                        choices=[
                            (0, "Poniedziałek"),
                            (1, "Wtorek"),
                            (2, "Środa"),
                            (3, "Czwartek"),
                            (4, "Piątek"),
                            (5, "Sobota"),
                            (6, "Niedziela"),
                        ],
                        null=True,
                    ),
                ),
                ("date", models.DateField(blank=True, null=True)),
                ("starts_at", models.TimeField()),
                ("ends_at", models.TimeField()),
                ("is_available", models.BooleanField(default=True)),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="availability_slots",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="availability_slots",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("instructor_id", "date", "weekday", "starts_at"),
                "indexes": [
                    models.Index(
                        fields=["school", "instructor", "weekday"],
                        name="availability_weekly_idx",
                    ),
                    models.Index(
                        fields=["school", "instructor", "date"],
                        name="availability_date_idx",
                    ),
                ],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(("ends_at__gt", models.F("starts_at"))),
                        name="availability_slot_end_after_start",
                    ),
                    models.CheckConstraint(
                        condition=(
                            models.Q(("date__isnull", True), ("weekday__isnull", False))
                            | models.Q(("date__isnull", False), ("weekday__isnull", True))
                        ),
                        name="availability_slot_weekday_or_date",
                    ),
                ],
            },
        ),
    ]
