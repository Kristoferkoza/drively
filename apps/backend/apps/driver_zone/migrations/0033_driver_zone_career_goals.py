import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0032_driver_zone_exam_mistakes"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneCareerGoal",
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
                ("slug", models.SlugField(max_length=120, unique=True)),
                ("title", models.CharField(max_length=160)),
                ("description", models.CharField(max_length=520)),
                (
                    "license_categories",
                    models.JSONField(blank=True, default=list),
                ),
                (
                    "required_qualifications",
                    models.JSONField(blank=True, default=list),
                ),
                ("required_documents", models.JSONField(blank=True, default=list)),
                ("medical_requirements", models.JSONField(blank=True, default=list)),
                ("suggested_steps", models.JSONField(blank=True, default=list)),
                ("estimated_timeline", models.CharField(blank=True, max_length=140)),
                (
                    "cost_level",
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
                (
                    "job_offer_type",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("DRIVER_CATEGORY_B", "Kierowca kat. B"),
                            ("DELIVERY_DRIVER", "Dostawca"),
                            ("COURIER", "Kurier"),
                            ("VAN_DRIVER", "Kierowca busa"),
                            ("DRIVER_CATEGORY_C", "Kierowca kat. C"),
                            ("DRIVER_CATEGORY_CE", "Kierowca C+E"),
                            ("BUS_DRIVER", "Kierowca autobusu"),
                            (
                                "INTERNATIONAL_TRANSPORT",
                                "Transport międzynarodowy",
                            ),
                            ("LOCAL_TRANSPORT", "Transport lokalny"),
                            ("SEASONAL_WORK", "Praca sezonowa"),
                            ("INTERNSHIP", "Staż/praktyka"),
                        ],
                        max_length=40,
                    ),
                ),
                ("material_search_tag", models.CharField(blank=True, max_length=80)),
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
                        name="dz_career_goal_active_idx",
                    ),
                    models.Index(fields=["slug"], name="dz_career_goal_slug_idx"),
                    models.Index(
                        fields=["job_offer_type"],
                        name="dz_career_goal_job_type_idx",
                    ),
                ],
            },
        ),
    ]
