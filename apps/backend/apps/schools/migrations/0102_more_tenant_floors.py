"""Row level security floor for the office task queue.

`schools_officetask` is created and read only through a resolved staff
membership, so `app.current_school` is always set and the plain school predicate
from `0101` closes it.

The other tables the same audit named need their own predicates: the
enrollment-scoped ones are written by learners through endpoints that do not yet
set `app.current_user`, and the publicly read ones are read without a school at
all.
"""

from django.db import migrations

FLOOR = """
ALTER TABLE schools_officetask ENABLE ROW LEVEL SECURITY;
CREATE POLICY office_task_in_scope ON schools_officetask
    FOR ALL
    USING (school_id = NULLIF(current_setting('app.current_school', true), '')::bigint)
    WITH CHECK (school_id = NULLIF(current_setting('app.current_school', true), '')::bigint);
"""

UNDO_FLOOR = """
DROP POLICY IF EXISTS office_task_in_scope ON schools_officetask;
ALTER TABLE schools_officetask DISABLE ROW LEVEL SECURITY;
"""


def apply_sql(sql):
    """Run the statements on PostgreSQL only; the fast lane is SQLite."""

    def run(apps, schema_editor):
        if schema_editor.connection.vendor != "postgresql":
            return
        schema_editor.execute(sql)

    return run


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0101_student_lead_tenant_floor"),
    ]

    operations = [
        migrations.RunPython(apply_sql(FLOOR), apply_sql(UNDO_FLOOR)),
    ]
