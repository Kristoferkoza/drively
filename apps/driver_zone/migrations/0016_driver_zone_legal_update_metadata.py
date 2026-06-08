from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0015_driver_zone_material_metadata"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="legal_scope",
            field=models.CharField(
                blank=True,
                choices=[("NATIONAL", "Krajowa"), ("LOCAL", "Lokalna")],
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="legal_impact_level",
            field=models.CharField(
                blank=True,
                choices=[
                    ("INFORMATIONAL", "Informacyjna"),
                    ("IMPORTANT_FOR_LEARNERS", "Ważna dla kursantów"),
                    ("IMPORTANT_FOR_SCHOOLS", "Ważna dla szkół"),
                    ("IMPORTANT_FOR_INSTRUCTORS", "Ważna dla instruktorów"),
                    (
                        "IMPORTANT_FOR_PROFESSIONAL_DRIVERS",
                        "Ważna dla kierowców zawodowych",
                    ),
                ],
                max_length=50,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="effective_from",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="summary_for_learners",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="summary_for_schools",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="summary_for_instructors",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="summary_for_professional_drivers",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="last_verified_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="checked_by_name",
            field=models.CharField(blank=True, max_length=150),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="checked_by_role",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "legal_scope"],
                name="dz_post_legal_scope_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "legal_impact_level"],
                name="dz_post_legal_impact_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "effective_from"],
                name="dz_post_effective_idx",
            ),
        ),
    ]
