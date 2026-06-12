# Generated for Drively Driver Zone legal update subscriptions.

import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0028_driver_zone_job_alerts"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneLegalUpdateSubscription",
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
                ("name", models.CharField(max_length=120)),
                ("city", models.CharField(blank=True, max_length=120)),
                ("license_category", models.CharField(blank=True, max_length=10)),
                (
                    "legal_scope",
                    models.CharField(
                        blank=True,
                        choices=[("NATIONAL", "Krajowa"), ("LOCAL", "Lokalna")],
                        max_length=20,
                    ),
                ),
                (
                    "legal_impact_level",
                    models.CharField(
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
                ("important_only", models.BooleanField(default=False)),
                ("is_active", models.BooleanField(default=True)),
                ("last_notified_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_legal_update_subscriptions",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-is_active", "-updated_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzonelegalupdatesubscription",
            index=models.Index(
                fields=["user", "is_active", "-updated_at"],
                name="dz_legal_sub_user_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonelegalupdatesubscription",
            index=models.Index(
                fields=["is_active", "last_notified_at"],
                name="dz_legal_sub_notify_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="driverzonelegalupdatesubscription",
            constraint=models.UniqueConstraint(
                fields=("user", "name"),
                name="uniq_driver_zone_legal_sub_name",
            ),
        ),
    ]
