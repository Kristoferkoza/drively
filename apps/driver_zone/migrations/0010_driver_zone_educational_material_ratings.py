from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0009_driver_zone_completed_educational_material"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="rating_average",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=3),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="rating_count",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "rating_average"],
                name="dz_post_rating_avg_idx",
            ),
        ),
        migrations.CreateModel(
            name="DriverZoneEducationalMaterialRating",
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
                ("value", models.PositiveSmallIntegerField()),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "post",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="educational_material_ratings",
                        to="driver_zone.driverzonepost",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_educational_material_ratings",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-updated_at",),
                "indexes": [
                    models.Index(
                        fields=["user", "updated_at"],
                        name="dz_edu_rating_user_idx",
                    ),
                    models.Index(fields=["post"], name="dz_edu_rating_post_idx"),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("user", "post"),
                        name="uniq_driver_zone_edu_material_rating",
                    ),
                    models.CheckConstraint(
                        condition=models.Q(value__gte=1, value__lte=5),
                        name="driver_zone_edu_rating_value_range",
                    ),
                ],
            },
        ),
    ]
