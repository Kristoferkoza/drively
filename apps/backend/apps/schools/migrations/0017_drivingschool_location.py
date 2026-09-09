from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0016_student_course_reviews"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="latitude",
            field=models.DecimalField(
                blank=True,
                decimal_places=6,
                max_digits=9,
                null=True,
            ),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="longitude",
            field=models.DecimalField(
                blank=True,
                decimal_places=6,
                max_digits=9,
                null=True,
            ),
        ),
        migrations.AddIndex(
            model_name="drivingschool",
            index=models.Index(
                fields=["is_active", "latitude", "longitude"],
                name="schools_ds_active_loc_idx",
            ),
        ),
    ]
