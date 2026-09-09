import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

# L26-SEC-07: attendance says where a named person was on a given day, so it
# joins the row-level-security floor from 0074 under the same predicate. The
# class itself is operational (no personal data) and stays outside it.
ENABLE_RLS = """
ALTER TABLE schools_theoryattendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY theory_attendance_in_scope ON schools_theoryattendance
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));
"""

DISABLE_RLS = """
DROP POLICY IF EXISTS theory_attendance_in_scope ON schools_theoryattendance;
ALTER TABLE schools_theoryattendance DISABLE ROW LEVEL SECURITY;
"""


def apply_sql(sql):
    """Run the statements on PostgreSQL only — the fast test lane is SQLite."""

    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0079_trainingcompletioncertificate_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="TheorySession",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("topic", models.CharField(max_length=200)),
                ("location", models.CharField(max_length=200)),
                ("starts_at", models.DateTimeField()),
                ("ends_at", models.DateTimeField()),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "branch",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="theory_sessions",
                        to="schools.branch",
                    ),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_theory_sessions",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "instructor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="theory_sessions",
                        to="schools.schoolstaffmembership",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="theory_sessions",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-starts_at", "-id"),
            },
        ),
        migrations.CreateModel(
            name="TheoryAttendance",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PRESENT", "Obecny"),
                            ("ABSENT", "Nieobecny"),
                            ("EXCUSED", "Nieobecność usprawiedliwiona"),
                        ],
                        default="PRESENT",
                        max_length=20,
                    ),
                ),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="theory_attendances",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "marked_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="marked_theory_attendances",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="attendances",
                        to="schools.theorysession",
                    ),
                ),
            ],
            options={
                "ordering": ("enrollment__user__last_name", "enrollment__user__first_name", "id"),
            },
        ),
        migrations.AddIndex(
            model_name="theorysession",
            index=models.Index(fields=["school", "starts_at"], name="theory_session_school_idx"),
        ),
        migrations.AddConstraint(
            model_name="theorysession",
            constraint=models.CheckConstraint(
                condition=models.Q(("ends_at__gt", models.F("starts_at"))),
                name="theory_session_ends_after_start",
            ),
        ),
        migrations.AddIndex(
            model_name="theoryattendance",
            index=models.Index(
                fields=["enrollment", "status"], name="theory_attendance_enroll_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="theoryattendance",
            constraint=models.UniqueConstraint(
                fields=("session", "enrollment"), name="uniq_theory_attendance_per_session"
            ),
        ),
        migrations.RunPython(apply_sql(ENABLE_RLS), apply_sql(DISABLE_RLS)),
    ]
