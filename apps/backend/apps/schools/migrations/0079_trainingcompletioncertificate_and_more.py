import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

# L26-SEC-07: both new tables carry personal data hanging off an enrollment, so
# they join the row-level-security floor introduced in 0074 under the same
# predicate. A new PII table outside the floor would rely on application filters
# alone — exactly what the floor exists to stop. SQLite (the fast test lane) has
# no RLS, hence the guarded RunSQL.
ENABLE_RLS = """
ALTER TABLE schools_trainingcompletioncertificate ENABLE ROW LEVEL SECURITY;
CREATE POLICY completion_certificate_in_scope ON schools_trainingcompletioncertificate
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));

ALTER TABLE schools_trainingcompletioncertificaterefusal ENABLE ROW LEVEL SECURITY;
CREATE POLICY completion_refusal_in_scope ON schools_trainingcompletioncertificaterefusal
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));
"""

DISABLE_RLS = """
DROP POLICY IF EXISTS completion_refusal_in_scope ON schools_trainingcompletioncertificaterefusal;
ALTER TABLE schools_trainingcompletioncertificaterefusal DISABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS completion_certificate_in_scope ON schools_trainingcompletioncertificate;
ALTER TABLE schools_trainingcompletioncertificate DISABLE ROW LEVEL SECURITY;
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
        ("schools", "0078_schoolvehicle_autocasco_valid_until"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="TrainingCompletionCertificate",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("number", models.CharField(max_length=32)),
                ("issued_at", models.DateTimeField()),
                ("requirements_snapshot", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "enrollment",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completion_certificate",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "issued_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="issued_completion_certificates",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completion_certificates",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-issued_at", "-id"),
                "indexes": [
                    models.Index(fields=["school", "issued_at"], name="completion_cert_school_idx")
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("school", "number"), name="uniq_completion_certificate_number"
                    )
                ],
            },
        ),
        migrations.CreateModel(
            name="TrainingCompletionCertificateRefusal",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("missing_requirements", models.JSONField(blank=True, default=list)),
                ("requirements_snapshot", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completion_certificate_refusals",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "requested_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="refused_completion_certificate_requests",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completion_certificate_refusals",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
                "indexes": [
                    models.Index(fields=["enrollment", "created_at"], name="completion_refusal_idx")
                ],
            },
        ),
        migrations.RunPython(apply_sql(ENABLE_RLS), apply_sql(DISABLE_RLS)),
    ]
