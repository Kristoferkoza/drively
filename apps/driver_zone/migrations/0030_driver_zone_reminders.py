# Generated for Drively driver-zone reminders.

import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0029_driver_zone_legal_update_subscriptions"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneReminder",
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
                ("title", models.CharField(max_length=140)),
                (
                    "reminder_type",
                    models.CharField(
                        choices=[
                            ("OC_INSURANCE", "OC"),
                            ("TECHNICAL_INSPECTION", "Przegląd techniczny"),
                            ("TIRE_CHANGE", "Wymiana opon"),
                            ("MEDICAL_EXAM", "Badanie lekarskie"),
                            ("LICENSE_EXPIRY", "Ważność prawa jazdy"),
                            ("OTHER", "Inny termin"),
                        ],
                        default="OTHER",
                        max_length=40,
                    ),
                ),
                ("due_date", models.DateField()),
                ("notify_days_before", models.PositiveSmallIntegerField(default=7)),
                (
                    "repeat_interval_months",
                    models.PositiveSmallIntegerField(blank=True, null=True),
                ),
                ("note", models.TextField(blank=True)),
                ("is_active", models.BooleanField(default=True)),
                ("completed_at", models.DateTimeField(blank=True, null=True)),
                ("last_notified_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_reminders",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("completed_at", "due_date", "-updated_at", "-id"),
                "indexes": [
                    models.Index(
                        fields=["user", "is_active", "due_date"],
                        name="dz_reminder_user_due_idx",
                    ),
                    models.Index(
                        fields=["is_active", "completed_at", "due_date"],
                        name="dz_reminder_notify_idx",
                    ),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("user", "title"),
                        name="uniq_driver_zone_reminder_title",
                    ),
                ],
            },
        ),
    ]
