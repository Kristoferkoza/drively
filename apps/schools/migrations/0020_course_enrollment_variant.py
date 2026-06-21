import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0019_course_offer_variants"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="course_variant",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="course_enrollments",
                to="schools.schoolcoursevariant",
            ),
        ),
    ]
