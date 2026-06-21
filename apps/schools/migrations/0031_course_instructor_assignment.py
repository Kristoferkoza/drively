import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0030_remove_elearning_course_variant_choice"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="assigned_instructor",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="assigned_course_enrollments",
                to="schools.schoolstaffmembership",
            ),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="assigned_instructor_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="instructor_assignment_note",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="preferred_instructor",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="preferred_course_enrollments",
                to="schools.schoolinstructor",
            ),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="preferred_instructor_name",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddIndex(
            model_name="courseenrollment",
            index=models.Index(
                fields=["school", "assigned_instructor", "status"],
                name="course_enroll_assigned_idx",
            ),
        ),
    ]
