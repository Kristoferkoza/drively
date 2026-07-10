import uuid
from decimal import Decimal

import django.core.validators
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models
from django.utils import timezone


def _user_display_name(user):
    first_name = (getattr(user, "first_name", "") or "").strip()
    last_name = (getattr(user, "last_name", "") or "").strip()
    full_name = f"{first_name} {last_name}".strip()
    return full_name or getattr(user, "email", "") or ""


def _lesson_student(lesson):
    if lesson.enrollment_id:
        return lesson.enrollment.user
    if lesson.driving_hour_balance_id:
        return lesson.driving_hour_balance.user
    return None


def _duration_minutes(lesson):
    return max(1, int((lesson.ends_at - lesson.starts_at).total_seconds() // 60))


def create_legacy_lesson_documentation(apps, schema_editor):
    DrivingLesson = apps.get_model("schools", "DrivingLesson")
    LessonOfficialEntry = apps.get_model("schools", "LessonOfficialEntry")
    LessonTeachingNote = apps.get_model("schools", "LessonTeachingNote")

    completed_lessons = (
        DrivingLesson.objects.filter(status="COMPLETED")
        .select_related(
            "category",
            "completed_by",
            "driving_hour_balance__user",
            "enrollment__user",
            "instructor__user",
            "school",
            "vehicle",
        )
        .iterator()
    )
    for lesson in completed_lessons:
        student = _lesson_student(lesson)
        local_start = timezone.localtime(lesson.starts_at)
        LessonOfficialEntry.objects.get_or_create(
            lesson=lesson,
            defaults={
                "school": lesson.school,
                "enrollment": lesson.enrollment if lesson.enrollment_id else None,
                "student_name_snapshot": _user_display_name(student) if student else "",
                "category_snapshot": lesson.category.code,
                "vehicle_registration_snapshot": (
                    lesson.vehicle.registration_number if lesson.vehicle_id else ""
                ),
                "instructor_name_snapshot": (
                    _user_display_name(lesson.instructor.user) if lesson.instructor_id else ""
                ),
                "instructor_record_number_snapshot": (
                    lesson.instructor.instructor_record_number if lesson.instructor_id else ""
                ),
                "lesson_date": local_start.date(),
                "started_at": lesson.starts_at,
                "ended_at": lesson.ends_at,
                "duration_minutes": _duration_minutes(lesson),
                "practice_units": lesson.practice_units,
                "official_topic": lesson.topic,
                "status": "LEGACY_UNVERIFIED",
                "created_by": lesson.completed_by,
                "updated_by": lesson.completed_by,
            },
        )
        LessonTeachingNote.objects.get_or_create(
            lesson=lesson,
            defaults={
                "school": lesson.school,
                "enrollment": lesson.enrollment if lesson.enrollment_id else None,
                "visibility": "STAFF_ONLY",
                "program_topic": lesson.topic,
                "legacy_completion_note": lesson.completion_note,
                "created_by": lesson.completed_by,
                "updated_by": lesson.completed_by,
            },
        )


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0043_drivingschool_logo_url"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="instructor_record_number",
            field=models.CharField(blank=True, max_length=64),
        ),
        migrations.CreateModel(
            name="LessonOfficialEntry",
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
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("student_name_snapshot", models.CharField(blank=True, max_length=255)),
                ("category_snapshot", models.CharField(max_length=16)),
                ("vehicle_registration_snapshot", models.CharField(blank=True, max_length=32)),
                ("instructor_name_snapshot", models.CharField(blank=True, max_length=255)),
                (
                    "instructor_record_number_snapshot",
                    models.CharField(blank=True, max_length=64),
                ),
                ("lesson_date", models.DateField()),
                ("started_at", models.DateTimeField()),
                ("ended_at", models.DateTimeField()),
                (
                    "duration_minutes",
                    models.PositiveSmallIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(600),
                        ],
                    ),
                ),
                (
                    "practice_units",
                    models.DecimalField(
                        decimal_places=2,
                        max_digits=5,
                        validators=[
                            django.core.validators.MinValueValidator(Decimal("0.25")),
                            django.core.validators.MaxValueValidator(Decimal("10.00")),
                        ],
                    ),
                ),
                (
                    "kilometers",
                    models.DecimalField(
                        blank=True,
                        decimal_places=1,
                        max_digits=7,
                        null=True,
                        validators=[
                            django.core.validators.MinValueValidator(Decimal("0.0")),
                            django.core.validators.MaxValueValidator(Decimal("1000.0")),
                        ],
                    ),
                ),
                ("official_topic", models.CharField(blank=True, max_length=255)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("DRAFT", "Wersja robocza"),
                            ("COMPLETED", "Uzupełniony"),
                            ("SIGNED", "Podpisany"),
                            ("LOCKED", "Zablokowany"),
                            ("LEGACY_UNVERIFIED", "Historyczny - niezweryfikowany"),
                        ],
                        default="DRAFT",
                        max_length=32,
                    ),
                ),
                ("instructor_signed_at", models.DateTimeField(blank=True, null=True)),
                (
                    "instructor_signature_method",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("SESSION_CONFIRMATION", "Potwierdzenie w sesji"),
                            ("PAPER", "Podpis papierowy"),
                            ("QUALIFIED_SIGNATURE", "Podpis kwalifikowany"),
                            ("TRUSTED_PROFILE", "Profil zaufany"),
                        ],
                        max_length=32,
                    ),
                ),
                ("student_signed_at", models.DateTimeField(blank=True, null=True)),
                (
                    "student_signature_method",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("SESSION_CONFIRMATION", "Potwierdzenie w sesji"),
                            ("PAPER", "Podpis papierowy"),
                            ("QUALIFIED_SIGNATURE", "Podpis kwalifikowany"),
                            ("TRUSTED_PROFILE", "Profil zaufany"),
                        ],
                        max_length=32,
                    ),
                ),
                ("locked_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_lesson_official_entries",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="lesson_official_entries",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "lesson",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="official_entry",
                        to="schools.drivinglesson",
                    ),
                ),
                (
                    "locked_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="locked_lesson_official_entries",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="lesson_official_entries",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "updated_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="updated_lesson_official_entries",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-lesson_date", "-started_at", "-id"),
            },
        ),
        migrations.CreateModel(
            name="LessonTeachingNote",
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
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "visibility",
                    models.CharField(
                        choices=[
                            ("STAFF_ONLY", "Tylko kadra"),
                            ("VISIBLE_TO_STUDENT", "Widoczna dla kursanta"),
                            ("MANAGER_ONLY", "Tylko kierownictwo"),
                        ],
                        default="STAFF_ONLY",
                        max_length=32,
                    ),
                ),
                ("program_topic", models.CharField(blank=True, max_length=255)),
                ("route_summary", models.CharField(blank=True, max_length=500)),
                ("tasks_performed", models.TextField(blank=True)),
                ("mistakes", models.TextField(blank=True)),
                ("instructor_interventions", models.TextField(blank=True)),
                (
                    "progress_rating",
                    models.PositiveSmallIntegerField(
                        blank=True,
                        null=True,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(5),
                        ],
                    ),
                ),
                ("next_lesson_plan", models.TextField(blank=True)),
                ("private_note", models.TextField(blank=True)),
                ("legacy_completion_note", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_lesson_teaching_notes",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="lesson_teaching_notes",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "lesson",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="teaching_note",
                        to="schools.drivinglesson",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="lesson_teaching_notes",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "updated_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="updated_lesson_teaching_notes",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="lessonofficialentry",
            index=models.Index(
                fields=["school", "status", "lesson_date"], name="les_off_school_status_date_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="lessonofficialentry",
            index=models.Index(
                fields=["enrollment", "lesson_date"], name="les_off_enrollment_date_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="lessonofficialentry",
            index=models.Index(fields=["lesson", "status"], name="les_off_lesson_status_idx"),
        ),
        migrations.AddIndex(
            model_name="lessonteachingnote",
            index=models.Index(
                fields=["school", "visibility", "created_at"], name="les_note_school_vis_date_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="lessonteachingnote",
            index=models.Index(
                fields=["enrollment", "created_at"], name="les_note_enroll_created_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="lessonteachingnote",
            index=models.Index(fields=["lesson", "visibility"], name="les_note_lesson_vis_idx"),
        ),
        migrations.AddConstraint(
            model_name="lessonofficialentry",
            constraint=models.CheckConstraint(
                condition=models.Q(("ended_at__gt", models.F("started_at"))),
                name="lesson_official_entry_end_after_start",
            ),
        ),
        migrations.AddConstraint(
            model_name="lessonofficialentry",
            constraint=models.CheckConstraint(
                condition=(
                    models.Q(("locked_at__isnull", True), ("locked_by__isnull", True))
                    | models.Q(("locked_at__isnull", False))
                ),
                name="lesson_official_entry_lock_timestamp_required",
            ),
        ),
        migrations.RunPython(create_legacy_lesson_documentation, migrations.RunPython.noop),
    ]
