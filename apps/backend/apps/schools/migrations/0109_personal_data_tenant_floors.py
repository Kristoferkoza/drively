"""Row level security for enrollments and staff memberships.

An enrollment is school scope or the learner's own account. Its predicate is
spelled out inline rather than reusing `app_enrollment_in_scope`, which reads
the same table and would be a policy defined in terms of itself, which
PostgreSQL refuses as infinite recursion.

A staff membership has four ways in, each a party that already sees the row: the
school the request proved, the person's own employment, a school the caller is
enrolled at, and a school the caller holds driving hours at. The last one covers
a customer who bought hours without a course and still has an instructor.

The read that proves the school runs outside the policies through
`db_scope.scope_bootstrap()`, rather than a policy keyed on `app.current_user`
that would resolve the scope in two queries.

`schools_funnelevent` stays out and stays on the exception list: it holds no
personal data, and its anonymous writes record several schools in one beacon, so
a policy there would change what the endpoint does rather than what it may see.
"""

from django.db import migrations

FLOOR = """
ALTER TABLE schools_courseenrollment ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_enrollment_in_scope ON schools_courseenrollment
    FOR ALL
    USING (
        school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
        OR user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
    )
    WITH CHECK (
        school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
        OR user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
    );

CREATE OR REPLACE FUNCTION app_staff_membership_in_scope(
    membership_school_id bigint,
    membership_user_id bigint
)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
    SELECT
        membership_school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
        OR membership_user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
        OR EXISTS (
            SELECT 1
            FROM schools_courseenrollment e
            WHERE e.school_id = membership_school_id
              AND e.user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
        )
        OR EXISTS (
            SELECT 1
            FROM schools_drivinghourbalance b
            WHERE b.school_id = membership_school_id
              AND b.user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
        );
$$;

ALTER TABLE schools_schoolstaffmembership ENABLE ROW LEVEL SECURITY;
CREATE POLICY staff_membership_in_scope ON schools_schoolstaffmembership
    FOR ALL
    USING (app_staff_membership_in_scope(school_id, user_id))
    WITH CHECK (app_staff_membership_in_scope(school_id, user_id));
"""

UNDO_FLOOR = """
DROP POLICY IF EXISTS staff_membership_in_scope ON schools_schoolstaffmembership;
ALTER TABLE schools_schoolstaffmembership DISABLE ROW LEVEL SECURITY;
DROP FUNCTION IF EXISTS app_staff_membership_in_scope(bigint, bigint);

DROP POLICY IF EXISTS course_enrollment_in_scope ON schools_courseenrollment;
ALTER TABLE schools_courseenrollment DISABLE ROW LEVEL SECURITY;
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
        ("schools", "0108_drop_candidate_profile_archived_at"),
    ]

    operations = [
        migrations.RunPython(apply_sql(FLOOR), apply_sql(UNDO_FLOOR)),
    ]
