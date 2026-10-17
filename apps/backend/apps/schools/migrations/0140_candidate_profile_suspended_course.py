"""A suspended course still trains the person, so it keeps the school's view of the profile.

Only the function changes: the policy from `0107` calls it by name. Without this
a suspended course read an empty PKK number, refused to save its PKK document
and froze the empty number when it was closed straight from the suspension.
"""

from django.db import migrations

FLOOR = """
CREATE OR REPLACE FUNCTION app_candidate_profile_in_scope(
    profile_user_id bigint,
    profile_category varchar
)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
    SELECT
        profile_user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
        OR EXISTS (
            SELECT 1
            FROM schools_courseenrollment e
            WHERE e.user_id = profile_user_id
              AND e.category = profile_category
              AND e.status IN STATUSES
              AND e.school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
        );
$$;
"""

RUNNING = FLOOR.replace("STATUSES", "('ACTIVE', 'SUSPENDED')")
ACTIVE_ONLY = FLOOR.replace("STATUSES", "('ACTIVE')")


def apply_sql(sql):
    """Run the statements on PostgreSQL only, as `0107` does: SQLite has no policies."""

    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0139_schoolvehicle_updated_at"),
    ]

    operations = [
        migrations.RunPython(apply_sql(RUNNING), apply_sql(ACTIVE_ONLY)),
    ]
