"""Row level security for learner inquiries.

`schools_studentlead` holds a name, a phone number, an address and free text,
and it was created after `0074`, which grants the application role every future
table, so it sat outside the floor by existing.

The write path is public: a request that has proved nothing but which school it
writes to declares that school as its scope before the insert, which is what
makes `WITH CHECK` satisfiable rather than a wall.
"""

from django.db import migrations

FLOOR = """
ALTER TABLE schools_studentlead ENABLE ROW LEVEL SECURITY;
CREATE POLICY student_lead_in_scope ON schools_studentlead
    FOR ALL
    USING (
        school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
    )
    WITH CHECK (
        school_id = NULLIF(current_setting('app.current_school', true), '')::bigint
    );
"""

UNDO_FLOOR = """
DROP POLICY IF EXISTS student_lead_in_scope ON schools_studentlead;
ALTER TABLE schools_studentlead DISABLE ROW LEVEL SECURITY;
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
        ("schools", "0100_account_anonymisation"),
    ]

    operations = [
        migrations.RunPython(apply_sql(FLOOR), apply_sql(UNDO_FLOOR)),
    ]
