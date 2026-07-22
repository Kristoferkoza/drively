"""Row Level Security floor for course documents, attachments and chat.

The ORM filters tenants opt-in, once per query. This adds a second layer the
request path cannot forget: Postgres itself refuses rows outside the school the
request already proved membership of.

Two settings carry the context, both session-local because the project runs in
autocommit - a transaction-local ``set_config(..., true)`` evaporates before the
statement that needs it:

``app.current_school``  the school a verified staff membership resolved to
``app.current_user``    the authenticated account, so a student still reads the
                        paperwork of their own courses across schools

Neither set means no rows. The floor only binds the request path, which enters
the ``drively_app`` role; migrations, management commands and the demo seed keep
running as the owner and still read every school. That boundary is deliberate -
retention has to delete globally, and a silent zero there would keep scans
forever instead of purging them.
"""

from django.db import migrations

FORWARD_SQL = """
-- Runtime role. NOLOGIN: nothing ever connects as it, the request path enters
-- it with SET ROLE. Created idempotently because a role is cluster-wide - the
-- test database re-runs this migration while the development one already has it.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'drively_app') THEN
        CREATE ROLE drively_app NOLOGIN;
    END IF;
END
$$;

GRANT drively_app TO CURRENT_USER;

-- SET ROLE swaps the role for *every* statement of the request, not only the
-- three policied tables, so the grant has to span the schema. ALTER DEFAULT
-- PRIVILEGES covers tables that later migrations create; GRANT ON ALL covers
-- the ones that already exist. Between them no table is ever missed, whatever
-- order the app migrations run in. A missing grant is a loud permission error,
-- never a silent empty result.
GRANT USAGE ON SCHEMA public TO drively_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO drively_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO drively_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO drively_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO drively_app;

-- One predicate for all three tables. NULLIF guards an empty string: an unset
-- setting is NULL and compares to nothing, but ''::bigint would raise.
CREATE OR REPLACE FUNCTION app_enrollment_in_scope(enrollment_id bigint)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM schools_courseenrollment e
        WHERE e.id = enrollment_id
          AND (
              e.school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
              OR e.user_id = NULLIF(current_setting('app.current_user', true), '')::bigint
          )
    );
$$;

ALTER TABLE schools_coursedocument ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_document_in_scope ON schools_coursedocument
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));

ALTER TABLE schools_coursechatmessage ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_chat_message_in_scope ON schools_coursechatmessage
    FOR ALL
    USING (app_enrollment_in_scope(enrollment_id))
    WITH CHECK (app_enrollment_in_scope(enrollment_id));

-- Attachments reach the enrollment through the document, so the predicate is
-- one hop longer. It re-checks the scope on the parent rather than leaning on
-- the parent's own policy, so the rule holds even read on its own.
ALTER TABLE schools_coursedocumentattachment ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_document_attachment_in_scope ON schools_coursedocumentattachment
    FOR ALL
    USING (
        EXISTS (
            SELECT 1
            FROM schools_coursedocument d
            WHERE d.id = document_id AND app_enrollment_in_scope(d.enrollment_id)
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM schools_coursedocument d
            WHERE d.id = document_id AND app_enrollment_in_scope(d.enrollment_id)
        )
    );
"""

# The role itself survives a reverse: it is cluster-wide, so another database
# may still grant against it. Dropping the policies and the privileges is what
# actually undoes the behaviour.
REVERSE_SQL = """
DROP POLICY IF EXISTS course_document_attachment_in_scope ON schools_coursedocumentattachment;
ALTER TABLE schools_coursedocumentattachment DISABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS course_chat_message_in_scope ON schools_coursechatmessage;
ALTER TABLE schools_coursechatmessage DISABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS course_document_in_scope ON schools_coursedocument;
ALTER TABLE schools_coursedocument DISABLE ROW LEVEL SECURITY;

DROP FUNCTION IF EXISTS app_enrollment_in_scope(bigint);

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM drively_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    REVOKE USAGE, SELECT ON SEQUENCES FROM drively_app;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM drively_app;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM drively_app;
REVOKE USAGE ON SCHEMA public FROM drively_app;
"""


def apply_sql(sql):
    """Run the statements on PostgreSQL only - the fast test lane is SQLite,
    which has no row level security to enable."""

    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0073_drop_dead_role_attribute_columns"),
    ]

    operations = [
        migrations.RunPython(
            apply_sql(FORWARD_SQL),
            apply_sql(REVERSE_SQL),
        ),
    ]
