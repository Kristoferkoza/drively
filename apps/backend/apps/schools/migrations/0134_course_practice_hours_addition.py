import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

# The added hours hang off an enrollment and carry an amount, so they join the
# row-level-security floor under the enrollment predicate, like instalments.
# SQLite (the fast test lane) has no RLS, hence the guarded RunSQL.
ENABLE_RLS = """
ALTER TABLE schools_coursepracticehoursaddition ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_practice_hours_addition_in_scope ON schools_coursepracticehoursaddition
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));
"""

DISABLE_RLS = """
DROP POLICY IF EXISTS course_practice_hours_addition_in_scope
    ON schools_coursepracticehoursaddition;
ALTER TABLE schools_coursepracticehoursaddition DISABLE ROW LEVEL SECURITY;
"""


def apply_sql(sql):
    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0133_documentation_audit_log_course_card"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CoursePracticeHoursAddition",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("hours", models.DecimalField(decimal_places=1, max_digits=4)),
                ("reason", models.CharField(max_length=255)),
                ("amount", models.PositiveIntegerField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="added_course_practice_hours",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="practice_hours_additions",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "installment",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="practice_hours_additions",
                        to="schools.courseinstallment",
                    ),
                ),
            ],
            options={
                "ordering": ("created_at", "id"),
            },
        ),
        migrations.RunPython(apply_sql(ENABLE_RLS), apply_sql(DISABLE_RLS)),
    ]
