from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0037_drop_cta_click_count"),
    ]

    operations = [
        migrations.DeleteModel(
            name="DriverZoneContentReport",
        ),
        migrations.DeleteModel(
            name="DriverZoneJobAlert",
        ),
        migrations.DeleteModel(
            name="DriverZoneSavedJobOffer",
        ),
        migrations.RemoveIndex(
            model_name="driverzonecareergoal",
            name="dz_career_goal_job_type_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_expiry_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_work_mode_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_job_type_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_exp_level_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_salary_min_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_salary_max_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_emp_status_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_job_contract_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_job_deadline_idx",
        ),
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_job_exp_notif_idx",
        ),
        migrations.RemoveField(
            model_name="driverzonecareergoal",
            name="job_offer_type",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="author_url",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="employer_description",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="employer_verification_status",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="employer_website_url",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="expires_at",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="external_url",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="is_remote_recruitment",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_application_deadline",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_benefits",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_contract_type",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_experience_level",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_offer_expiry_notified_at",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_offer_type",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_requirements",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_responsibilities",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_salary",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_salary_max",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_salary_min",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_work_mode",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="job_work_system",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="purchase_url",
        ),
        migrations.RemoveField(
            model_name="driverzoneuserpreference",
            name="interested_in_job_offers",
        ),
        migrations.RemoveField(
            model_name="driverzoneuserpreference",
            name="job_offer_types",
        ),
        migrations.AlterField(
            model_name="driverzonepost",
            name="kind",
            field=models.CharField(
                choices=[
                    ("EDUCATIONAL_MATERIAL", "Materiał edukacyjny"),
                    ("LEGAL_UPDATE", "Aktualność prawna"),
                ],
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="driverzonepost",
            name="rejection_reason",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SPAM", "Spam"),
                    ("LOW_QUALITY", "Niska jakość"),
                    ("WRONG_CATEGORY", "Błędna kategoria"),
                    ("RULES_VIOLATION", "Naruszenie regulaminu"),
                    ("MISSING_AUTHOR_DATA", "Brak danych autora"),
                    ("OTHER", "Inny powód"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="driverzonepoststatushistory",
            name="rejection_reason",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SPAM", "Spam"),
                    ("LOW_QUALITY", "Niska jakość"),
                    ("WRONG_CATEGORY", "Błędna kategoria"),
                    ("RULES_VIOLATION", "Naruszenie regulaminu"),
                    ("MISSING_AUTHOR_DATA", "Brak danych autora"),
                    ("OTHER", "Inny powód"),
                ],
                max_length=40,
            ),
        ),
    ]
