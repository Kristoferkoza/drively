"""Row level security for learner inquiries (L26-SEC-09 slice 2/3).

This is the table the audit of 2026-08-01 named: `schools_studentlead` holds a
name, a phone number, an e-mail address and whatever the person wrote in the
message, and it was born after `0074`, which grants the application role every
future table. So it sat outside the floor by simply existing, and one forgotten
`.filter(school=...)` would have handed one school another school's inquiries.

The write path is public: anybody reading a school's page can send an inquiry,
and that request has proved nothing except which school it is writing to. It
declares that school as its scope before the insert (`create_student_lead`),
which is what makes `WITH CHECK` a rule the endpoint can satisfy rather than a
wall in front of it.

`schools_funnelevent`, the other table from that finding, deliberately waits for
the next slice: its rows may carry no school at all (an unknown identifier is
recorded without a subject on purpose) and its write path deduplicates through a
read, so a policy there changes behaviour rather than only restricting it. That
needs its own verification, not a shared migration.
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
