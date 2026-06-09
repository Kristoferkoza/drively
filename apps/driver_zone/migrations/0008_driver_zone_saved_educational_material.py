import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0007_driver_zone_saved_job_offer"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneSavedEducationalMaterial",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "post",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="saved_as_educational_material_by_users",
                        to="driver_zone.driverzonepost",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="saved_driver_zone_educational_materials",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
                "indexes": [
                    models.Index(
                        fields=["user", "created_at"],
                        name="dz_saved_edu_user_idx",
                    ),
                    models.Index(fields=["post"], name="dz_saved_edu_post_idx"),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("user", "post"),
                        name="uniq_driver_zone_saved_edu_material",
                    ),
                ],
            },
        ),
    ]
