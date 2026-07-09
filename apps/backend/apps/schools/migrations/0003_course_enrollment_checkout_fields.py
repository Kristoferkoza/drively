import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0002_public_search_models"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="course_offer",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="course_enrollments",
                to="schools.schoolcourseoffer",
            ),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="selected_extra_uuids",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="total_price",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
