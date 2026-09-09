from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0034_driver_zone_user_preference_job_interest"),
    ]

    operations = [
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_author_status_idx",
        ),
        migrations.AlterField(
            model_name="driverzonepost",
            name="author_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("VERIFIED_INSTRUCTOR", "Zweryfikowany instruktor"),
                    ("VERIFIED_SCHOOL", "Zweryfikowana szkoła"),
                    ("DRIVELY_PARTNER", "Partner Drivingo"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="driverzonepost",
            name="employer_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("UNVERIFIED", "Niezweryfikowana"),
                    ("VERIFIED_COMPANY", "Zweryfikowana firma"),
                    ("DRIVELY_PARTNER", "Partner Drivingo"),
                ],
                max_length=40,
            ),
        ),
    ]
