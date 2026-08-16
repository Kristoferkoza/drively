"""Drop the PKK columns the course no longer owns.

Runs after the backfill, so the numbers already live on the profiles. The
backfill's reverse copies them back, which is what keeps this reversible.
"""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0105_candidate_profile_backfill"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="pkk_number",
        ),
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="pkk_downloaded_at",
        ),
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="pkk_returned_at",
        ),
    ]
