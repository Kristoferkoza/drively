from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneTag",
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
                ("slug", models.SlugField(max_length=80, unique=True)),
                ("label", models.CharField(max_length=100)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ("label",),
            },
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="license_category",
            field=models.CharField(blank=True, max_length=10),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="tags",
            field=models.ManyToManyField(
                blank=True,
                related_name="posts",
                to="driver_zone.driverzonetag",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "license_category"],
                name="dz_post_license_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "city"],
                name="dz_post_city_idx",
            ),
        ),
    ]
