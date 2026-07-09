import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0030_driver_zone_reminders"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneUserPreference",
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
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                ("city", models.CharField(blank=True, max_length=120)),
                (
                    "course_stage",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("BEFORE_COURSE", "Przed kursem"),
                            ("THEORY_IN_PROGRESS", "W trakcie teorii"),
                            ("FIRST_DRIVES", "Pierwsze jazdy"),
                            ("BEFORE_INTERNAL_EXAM", "Przed egzaminem wewnętrznym"),
                            ("BEFORE_STATE_EXAM", "Przed egzaminem państwowym"),
                            ("AFTER_FAILED_EXAM", "Po niezdanym egzaminie"),
                            ("AFTER_PASSED_EXAM", "Po zdanym egzaminie"),
                        ],
                        max_length=40,
                    ),
                ),
                ("license_categories", models.JSONField(blank=True, default=list)),
                ("topics", models.JSONField(blank=True, default=list)),
                ("learning_categories", models.JSONField(blank=True, default=list)),
                ("job_offer_types", models.JSONField(blank=True, default=list)),
                ("notify_about_recommendations", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_preferences",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-updated_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzoneuserpreference",
            index=models.Index(fields=["city"], name="dz_user_pref_city_idx"),
        ),
        migrations.AddIndex(
            model_name="driverzoneuserpreference",
            index=models.Index(fields=["course_stage"], name="dz_user_pref_stage_idx"),
        ),
    ]
