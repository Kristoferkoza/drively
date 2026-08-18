"""Row level security for enrollments and staff memberships (L26-SEC-09, 3/3).

The last two tables of the personal-data batch, and the two the batch was split
around: an enrollment is a named learner in a named school, a membership is a
named employee, and both were readable across schools by any query that forgot
its filter.

They were left for their own change because each one is read by half the
product, and a policy that is one clause too tight does not raise anything - it
returns an empty list, which looks like a product with no data rather than a
bug.

**Enrollment.** School scope or the learner's own account, the same two settings
`0074` already uses for the paperwork hanging off an enrollment. The predicate
is spelled out inline rather than reusing `app_enrollment_in_scope`: that
function reads `schools_courseenrollment`, so using it as that table's own
policy would be a policy defined in terms of itself, which PostgreSQL refuses as
infinite recursion.

**Staff membership.** Three ways in, and each one is a party that already sees
the row:

* the school the request proved, which is the panel;
* the person's own membership, which is their own employment;
* a school the caller is enrolled at, which is how a learner sees the name of
  the instructor teaching them. Without this clause the course list still
  renders, only with no instructor on it - the silent shape a too-tight policy
  takes;
* a school the caller holds driving hours at. Same claim, different door: a
  customer who bought hours without signing up for a course has an instructor
  too, and three clauses left them looking at a lesson whose instructor row
  they could not read. Found by the standalone-balance test, not by reading.

What is deliberately **not** in the predicate is the read that proves the school
in the first place. That one runs outside the policies through
`db_scope.scope_bootstrap()`, per the owner's ruling of 2026-08-11: one narrow,
named exception rather than a policy keyed on `app.current_user`, which would
leave the school scope resolved by two queries instead of one.

`schools_funnelevent` stays out of this batch and stays on the list in
`test_tenant_floor_coverage.py`. It holds no personal data by construction (see
`models/funnel.py`), and its writes come from anonymous traffic that records
several schools in one beacon, so a policy there changes what the endpoint does
rather than only what it may see.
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
