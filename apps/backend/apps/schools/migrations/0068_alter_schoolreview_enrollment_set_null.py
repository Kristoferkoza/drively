import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0066_backfill_role_attributes"),
    ]

    operations = [
        migrations.AlterField(
            model_name="schoolreview",
            name="enrollment",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="review",
                to="schools.courseenrollment",
            ),
        ),
    ]
