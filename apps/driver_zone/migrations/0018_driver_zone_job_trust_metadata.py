from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0017_driver_zone_material_quality_metadata"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="employer_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("UNVERIFIED", "Niezweryfikowana"),
                    ("VERIFIED_COMPANY", "Zweryfikowana firma"),
                    ("DRIVELY_PARTNER", "Partner Drively"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="employer_description",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="employer_website_url",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_contract_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("EMPLOYMENT_CONTRACT", "Umowa o pracę"),
                    ("B2B", "B2B"),
                    ("MANDATE_CONTRACT", "Umowa zlecenie"),
                    ("TEMPORARY_CONTRACT", "Umowa tymczasowa"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_benefits",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_application_deadline",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="is_remote_recruitment",
            field=models.BooleanField(default=False),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "employer_verification_status"],
                name="dz_post_emp_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_contract_type"],
                name="dz_post_job_contract_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_application_deadline"],
                name="dz_post_job_deadline_idx",
            ),
        ),
    ]
