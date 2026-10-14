from django.db import migrations
from django.db.models.functions import Lower


def lowercase_emails(apps, schema_editor):
    # The case constraint already refuses ASCII twins; a Unicode pair would fail the unique index, never merge.
    User = apps.get_model("users", "User")
    User.objects.exclude(email=Lower("email")).update(email=Lower("email"))


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0033_school_join_request_received_notification"),
    ]

    operations = [
        # The typed letter case is not kept, so the reverse has nothing to restore.
        migrations.RunPython(lowercase_emails, migrations.RunPython.noop),
    ]
