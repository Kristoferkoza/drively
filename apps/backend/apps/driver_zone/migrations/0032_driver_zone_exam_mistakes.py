import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0031_driver_zone_user_preferences"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneExamMistake",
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
                (
                    "uuid",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        unique=True,
                    ),
                ),
                ("slug", models.SlugField(max_length=100, unique=True)),
                ("title", models.CharField(max_length=140)),
                ("description", models.CharField(max_length=420)),
                (
                    "recommended_action",
                    models.CharField(blank=True, max_length=500),
                ),
                ("material_search_tag", models.CharField(blank=True, max_length=80)),
                ("license_category", models.CharField(blank=True, max_length=10)),
                ("city", models.CharField(blank=True, max_length=120)),
                (
                    "severity",
                    models.CharField(
                        choices=[
                            ("LOW", "Niski"),
                            ("MEDIUM", "Średni"),
                            ("HIGH", "Wysoki"),
                        ],
                        default="MEDIUM",
                        max_length=20,
                    ),
                ),
                ("is_active", models.BooleanField(default=True)),
                ("order", models.PositiveSmallIntegerField(default=100)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("order", "title"),
                "indexes": [
                    models.Index(
                        fields=["is_active", "order"],
                        name="dz_exam_mistake_active_idx",
                    ),
                    models.Index(fields=["slug"], name="dz_exam_mistake_slug_idx"),
                    models.Index(
                        fields=["license_category", "city"],
                        name="dz_exam_mistake_scope_idx",
                    ),
                ],
            },
        ),
    ]
