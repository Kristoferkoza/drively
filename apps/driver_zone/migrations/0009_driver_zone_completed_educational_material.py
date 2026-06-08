from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0008_driver_zone_saved_educational_material"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneCompletedEducationalMaterial",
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
                ("completed_at", models.DateTimeField(auto_now_add=True)),
                (
                    "post",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completed_as_educational_material_by_users",
                        to="driver_zone.driverzonepost",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="completed_driver_zone_educational_materials",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-completed_at",),
                "indexes": [
                    models.Index(
                        fields=["user", "completed_at"],
                        name="dz_completed_edu_user_idx",
                    ),
                    models.Index(fields=["post"], name="dz_completed_edu_post_idx"),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("user", "post"),
                        name="uniq_driver_zone_completed_edu_material",
                    )
                ],
            },
        ),
    ]
