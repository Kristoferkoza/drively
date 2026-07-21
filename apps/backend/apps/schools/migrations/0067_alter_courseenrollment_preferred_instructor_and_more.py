import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0066_backfill_role_attributes"),
    ]

    operations = [
        migrations.AlterField(
            model_name="courseenrollment",
            name="preferred_instructor",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="preferred_course_enrollments",
                to="schools.schoolstaffmembership",
            ),
        ),
        migrations.AlterField(
            model_name="instructorassignmentproposal",
            name="previous_preferred_instructor",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="assignment_proposals_as_previous_preference",
                to="schools.schoolstaffmembership",
            ),
        ),
    ]
