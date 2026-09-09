import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0109_personal_data_tenant_floors"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoollead",
            name="created_school",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="originating_leads",
                to="schools.drivingschool",
            ),
        ),
    ]
