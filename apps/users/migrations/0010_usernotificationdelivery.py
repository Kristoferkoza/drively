# Generated manually for the notification delivery pipeline.

import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0009_usernotification"),
    ]

    operations = [
        migrations.CreateModel(
            name="UserNotificationDelivery",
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
                (
                    "channel",
                    models.CharField(
                        choices=[
                            ("platform", "Platforma"),
                            ("email", "E-mail"),
                            ("sms", "SMS"),
                            ("push", "Push"),
                        ],
                        default="platform",
                        max_length=20,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("pending", "Oczekuje"),
                            ("delivered", "Dostarczono"),
                            ("failed", "Błąd"),
                            ("skipped", "Pominięto"),
                        ],
                        default="pending",
                        max_length=20,
                    ),
                ),
                ("scheduled_at", models.DateTimeField(blank=True, null=True)),
                ("delivered_at", models.DateTimeField(blank=True, null=True)),
                ("provider_message_id", models.CharField(blank=True, max_length=255)),
                ("error_message", models.TextField(blank=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "notification",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="deliveries",
                        to="users.usernotification",
                    ),
                ),
            ],
            options={
                "verbose_name": "user notification delivery",
                "verbose_name_plural": "user notification deliveries",
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="usernotificationdelivery",
            index=models.Index(
                fields=["channel", "status", "-created_at"],
                name="notif_delivery_queue_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="usernotificationdelivery",
            index=models.Index(
                fields=["notification", "channel"],
                name="notif_delivery_notif_chan_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="usernotificationdelivery",
            constraint=models.UniqueConstraint(
                fields=("notification", "channel"),
                name="unique_notification_delivery_channel",
            ),
        ),
    ]
