"""Drop the archive timestamp nobody read.

`archive()` wrote it, one test asserted it had been written, and no serializer,
selector, report or admin ever asked for it. What the product does read is the
status: an archived profile is closed, and `updated_at` already records when
that last write happened, because archiving is terminal.
"""

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0107_candidate_profile_tenant_floor"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="candidateprofile",
            name="archived_at",
        ),
    ]
