from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0038_drop_job_board_and_user_submissions"),
    ]

    operations = [
        migrations.DeleteModel(
            name="DriverZoneCareerGoal",
        ),
        migrations.DeleteModel(
            name="DriverZoneEducationalMaterialRating",
        ),
        migrations.DeleteModel(
            name="DriverZoneUserPreference",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_rating_avg_idx",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="rating_average",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="rating_count",
        ),
    ]
