"""Point the course requirements at a candidate profile.

Only the link, so the next migration can carry the numbers across while the
old columns are still there to read.
"""

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0103_candidate_profile"),
    ]

    operations = [
        migrations.AddField(
            model_name="courserequirementstatus",
            name="candidate_profile",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="course_requirements",
                to="schools.candidateprofile",
            ),
        ),
    ]
