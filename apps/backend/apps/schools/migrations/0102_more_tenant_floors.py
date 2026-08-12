"""Row level security floor for the office task queue (audit of 2026-08-12).

The audit found tables with a FK to DrivingSchool that `0074` granted the
application role but never put a policy under, so the role could read them across
schools. `schools_officetask` is the one that is safe to close with the plain
school predicate from `0101`: it is created and read exclusively through a
resolved staff membership (`create_office_task`, the office-task API), so
`app.current_school` is always set for it and no other party ever touches it.

The other tables from that finding wait for their own change. The enrollment-
scoped ones (driving lessons, course exams, instructor proposals and their
history) are also written by the student in a user context, but the endpoints
that do so do not yet set `app.current_user`, so an enrollment predicate would
refuse the learner's own write until those write paths declare their scope. The
publicly read ones (reviews, offers, services) and the membership table (read to
establish the scope in the first place) need a different predicate entirely.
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
