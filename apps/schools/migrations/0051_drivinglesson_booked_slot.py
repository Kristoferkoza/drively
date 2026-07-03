import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0050_lessondocumentationreminder"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="booked_slot",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="booked_lessons",
                to="schools.instructorbookablelessonslot",
            ),
        ),
    ]
