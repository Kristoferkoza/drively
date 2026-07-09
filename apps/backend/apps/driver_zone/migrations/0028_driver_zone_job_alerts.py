import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0027_driver_zone_glossary_terms"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneJobAlert",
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
                (
                    "job_contract_type",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("EMPLOYMENT_CONTRACT", "Umowa o pracę"),
                            ("B2B", "B2B"),
                            ("MANDATE_CONTRACT", "Umowa zlecenie"),
                            ("TEMPORARY_CONTRACT", "Umowa tymczasowa"),
                        ],
                        max_length=40,
                    ),
                ),
                (
                    "job_work_mode",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("LOCAL", "Lokalna"),
                            ("NATIONAL", "Krajowa"),
                            ("INTERNATIONAL", "Międzynarodowa"),
                            ("MIXED", "Mieszana"),
                        ],
                        max_length=32,
                    ),
                ),
                (
                    "job_experience_level",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("NO_EXPERIENCE", "Bez doświadczenia"),
                            (
                                "EXPERIENCE_WELCOME",
                                "Doświadczenie mile widziane",
                            ),
                            ("EXPERIENCE_REQUIRED", "Wymagane doświadczenie"),
                            (
                                "PROFESSIONAL_EXPERIENCE",
                                "Doświadczenie w transporcie zawodowym",
                            ),
                        ],
                        max_length=40,
                    ),
                ),
                ("is_active", models.BooleanField(default=True)),
                ("last_notified_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_job_alerts",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-is_active", "-updated_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzonejobalert",
            index=models.Index(
                fields=["user", "is_active", "-updated_at"],
                name="dz_job_alert_user_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonejobalert",
            index=models.Index(
                fields=["is_active", "last_notified_at"],
                name="dz_job_alert_notify_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="driverzonejobalert",
            constraint=models.UniqueConstraint(
                fields=("user", "name"),
                name="uniq_driver_zone_job_alert_name",
            ),
        ),
    ]
