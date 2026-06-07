from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0005_driver_zone_job_offer_type"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="job_experience_level",
            field=models.CharField(
                blank=True,
                choices=[
                    ("NO_EXPERIENCE", "Bez doświadczenia"),
                    ("EXPERIENCE_WELCOME", "Doświadczenie mile widziane"),
                    ("EXPERIENCE_REQUIRED", "Wymagane doświadczenie"),
                    (
                        "PROFESSIONAL_EXPERIENCE",
                        "Doświadczenie w transporcie zawodowym",
                    ),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_salary_max",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_salary_min",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_experience_level"],
                name="dz_post_exp_level_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_salary_min"],
                name="dz_post_salary_min_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_salary_max"],
                name="dz_post_salary_max_idx",
            ),
        ),
    ]
