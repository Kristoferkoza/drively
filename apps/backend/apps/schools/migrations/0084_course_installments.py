import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

# L26-SEC-07: the instalment schedule hangs off an enrollment and carries
# financial data, so it joins the row-level-security floor from 0074 under the
# same predicate. A new table outside the floor would rely on application
# filters alone — exactly what the floor exists to stop. SQLite (the fast test
# lane) has no RLS, hence the guarded RunSQL.
ENABLE_RLS = """
ALTER TABLE schools_courseinstallment ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_installment_in_scope ON schools_courseinstallment
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));
"""

DISABLE_RLS = """
DROP POLICY IF EXISTS course_installment_in_scope ON schools_courseinstallment;
ALTER TABLE schools_courseinstallment DISABLE ROW LEVEL SECURITY;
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
        ("schools", "0083_courseenrollment_closed_at_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CourseInstallment",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("amount", models.PositiveIntegerField()),
                ("due_on", models.DateField()),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="created_course_installments",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="installments",
                        to="schools.courseenrollment",
                    ),
                ),
            ],
            options={
                "ordering": ("due_on", "created_at", "id"),
                "indexes": [
                    models.Index(fields=["enrollment", "due_on"], name="installment_due_idx")
                ],
            },
        ),
        migrations.RunPython(apply_sql(ENABLE_RLS), apply_sql(DISABLE_RLS)),
    ]
