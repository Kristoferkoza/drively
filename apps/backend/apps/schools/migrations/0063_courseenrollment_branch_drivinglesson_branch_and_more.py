import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0062_default_branch_backfill"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="course_enrollments",
                to="schools.branch",
            ),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="driving_lessons",
                to="schools.branch",
            ),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="vehicles",
                to="schools.branch",
            ),
        ),
    ]
