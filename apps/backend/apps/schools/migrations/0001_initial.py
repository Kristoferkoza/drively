import uuid

import django.core.validators
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="DrivingSchool",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(max_length=255)),
                ("city", models.CharField(max_length=120)),
                ("street", models.CharField(blank=True, max_length=255)),
                ("postal_code", models.CharField(blank=True, max_length=16)),
                ("phone", models.CharField(blank=True, max_length=32)),
                ("email", models.EmailField(blank=True, max_length=254)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("name", "city"),
            },
        ),
        migrations.CreateModel(
            name="CourseEnrollment",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("category", models.CharField(max_length=16)),
                ("course_label", models.CharField(blank=True, max_length=120)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("ACTIVE", "Aktywny"),
                            ("SUSPENDED", "Zawieszony"),
                            ("INACTIVE", "Zakończony"),
                        ],
                        default="ACTIVE",
                        max_length=20,
                    ),
                ),
                ("instructor_name", models.CharField(blank=True, max_length=255)),
                ("instructor_phone", models.CharField(blank=True, max_length=32)),
                ("started_at", models.DateField()),
                ("last_lesson_at", models.DateTimeField(blank=True, null=True)),
                ("next_lesson_at", models.DateTimeField(blank=True, null=True)),
                ("theory_done", models.PositiveSmallIntegerField(default=0)),
                ("theory_required", models.PositiveSmallIntegerField(default=30)),
                ("first_aid_done", models.PositiveSmallIntegerField(default=0)),
                ("first_aid_required", models.PositiveSmallIntegerField(default=6)),
                ("practice_done", models.PositiveSmallIntegerField(default=0)),
                (
                    "practice_required",
                    models.PositiveSmallIntegerField(
                        default=30,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(100),
                        ],
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="course_enrollments",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="course_enrollments",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("status", "-started_at", "-created_at"),
            },
        ),
        migrations.CreateModel(
            name="SchoolStaffMembership",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("position", models.CharField(blank=True, max_length=120)),
                ("categories", models.JSONField(blank=True, default=list)),
                ("permissions", models.JSONField(blank=True, default=dict)),
                ("active_students_count", models.PositiveIntegerField(default=0)),
                ("next_lesson_at", models.DateTimeField(blank=True, null=True)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="staff_memberships",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="school_staff_memberships",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("school__name",),
            },
        ),
        migrations.AddIndex(
            model_name="drivingschool",
            index=models.Index(fields=["uuid"], name="schools_dri_uuid_0d4a08_idx"),
        ),
        migrations.AddIndex(
            model_name="drivingschool",
            index=models.Index(fields=["is_active", "city"], name="schools_dri_is_acti_c0bd2f_idx"),
        ),
        migrations.AddIndex(
            model_name="courseenrollment",
            index=models.Index(fields=["user", "status"], name="schools_cou_user_id_885d58_idx"),
        ),
        migrations.AddIndex(
            model_name="courseenrollment",
            index=models.Index(fields=["school", "status"], name="schools_cou_school__338e0a_idx"),
        ),
        migrations.AddIndex(
            model_name="schoolstaffmembership",
            index=models.Index(fields=["user", "is_active"], name="schools_sch_user_id_2525ce_idx"),
        ),
        migrations.AddConstraint(
            model_name="schoolstaffmembership",
            constraint=models.UniqueConstraint(
                fields=("user", "school"), name="unique_school_staff_membership"
            ),
        ),
    ]
