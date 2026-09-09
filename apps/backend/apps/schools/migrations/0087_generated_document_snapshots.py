import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

# L26-SEC-07: a table naming a person and what they were handed joins the row
# level security floor from 0074 under the same predicate.
ENABLE_RLS = """
ALTER TABLE schools_generateddocumentsnapshot ENABLE ROW LEVEL SECURITY;
CREATE POLICY document_snapshot_in_scope ON schools_generateddocumentsnapshot
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));
"""

DISABLE_RLS = """
DROP POLICY IF EXISTS document_snapshot_in_scope ON schools_generateddocumentsnapshot;
ALTER TABLE schools_generateddocumentsnapshot DISABLE ROW LEVEL SECURITY;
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
        ("schools", "0086_pkk_lifecycle"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="GeneratedDocumentSnapshot",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("kind", models.CharField(max_length=40)),
                ("template_version", models.CharField(blank=True, max_length=255)),
                ("payload_hash", models.CharField(max_length=64)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "created_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="generated_document_snapshots",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="document_snapshots",
                        to="schools.courseenrollment",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
                "indexes": [
                    models.Index(
                        fields=["enrollment", "kind", "-created_at"],
                        name="doc_snapshot_history_idx",
                    )
                ],
            },
        ),
        migrations.RunPython(apply_sql(ENABLE_RLS), apply_sql(DISABLE_RLS)),
    ]
