# QA-28: the branch column on office tasks, learner inquiries and service
# orders; empty means visible to the whole school, see
# `selectors/branch_scope.py::apply_branch_scope_or_unfiled`.

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0124_enrollment_created_by"),
    ]

    operations = [
        migrations.AddField(
            model_name="officetask",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="office_tasks",
                to="schools.branch",
            ),
        ),
        migrations.AddField(
            model_name="schoolserviceorder",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="service_orders",
                to="schools.branch",
            ),
        ),
        migrations.AddField(
            model_name="studentlead",
            name="branch",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="student_leads",
                to="schools.branch",
            ),
        ),
    ]
