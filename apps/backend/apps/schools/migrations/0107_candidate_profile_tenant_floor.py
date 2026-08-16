"""Row level security for the candidate profile.

The table has no `school_id`, because the profile belongs to a person, so the
tenant predicate every other policied table uses does not apply here. The floor
is the owner, plus any school currently training that person **in that
category**.

The category is the part worth stating twice: without it a school teaching B
would read a C profile that a competitor is running, for a learner they happen
to share. Access also follows the training rather than its history, so a course
that ended stops granting it.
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
              AND e.status = 'ACTIVE'
              AND e.school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
        );
$$;

ALTER TABLE schools_candidateprofile ENABLE ROW LEVEL SECURITY;
CREATE POLICY candidate_profile_in_scope ON schools_candidateprofile
    FOR ALL
    USING (app_candidate_profile_in_scope(user_id, category))
    WITH CHECK (app_candidate_profile_in_scope(user_id, category));
"""

UNDO_FLOOR = """
DROP POLICY IF EXISTS candidate_profile_in_scope ON schools_candidateprofile;
ALTER TABLE schools_candidateprofile DISABLE ROW LEVEL SECURITY;
DROP FUNCTION IF EXISTS app_candidate_profile_in_scope(bigint, varchar);
"""


def apply_sql(sql):
    """Run the statements on PostgreSQL only.

    The fast test lane is SQLite, which has neither roles nor policies, and the
    same guard is what `0074` uses.
    """

    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0106_drop_course_pkk_columns"),
    ]

    operations = [
        migrations.RunPython(apply_sql(FLOOR), apply_sql(UNDO_FLOOR)),
    ]
