from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0016_driver_zone_legal_update_metadata"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="material_difficulty_level",
            field=models.CharField(
                blank=True,
                choices=[
                    ("BASIC", "Podstawowy"),
                    ("INTERMEDIATE", "Średniozaawansowany"),
                    ("ADVANCED", "Zaawansowany"),
                ],
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="estimated_learning_minutes",
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="learning_goal",
            field=models.CharField(blank=True, max_length=300),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="practice_tasks",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="recommended_after_problem",
            field=models.CharField(blank=True, max_length=250),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "material_difficulty_level"],
                name="dz_post_mat_diff_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "estimated_learning_minutes"],
                name="dz_post_mat_minutes_idx",
            ),
        ),
    ]
