import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0028_alter_usernotification_type"),
    ]

    operations = [
        migrations.CreateModel(
            name="EmailProviderEvent",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("provider", models.CharField(choices=[("resend", "Resend")], max_length=32)),
                ("provider_event_id", models.CharField(max_length=160)),
                ("event_type", models.CharField(max_length=40)),
                ("recipient", models.EmailField(blank=True, max_length=254)),
                ("provider_message_id", models.CharField(blank=True, max_length=255)),
                ("bounce_type", models.CharField(blank=True, max_length=32)),
                ("bounce_subtype", models.CharField(blank=True, max_length=32)),
                ("payload", models.JSONField(blank=True, default=dict)),
                ("received_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "indexes": [
                    models.Index(
                        fields=["recipient", "event_type", "-received_at"],
                        name="users_email_recipie_8fbc6f_idx",
                    )
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("provider", "provider_event_id"), name="unique_email_provider_event"
                    )
                ],
            },
        ),
        migrations.CreateModel(
            name="EmailSuppression",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("email", models.EmailField(max_length=254, unique=True)),
                (
                    "reason",
                    models.CharField(
                        choices=[
                            ("hard_bounce", "Twarde odbicie"),
                            ("complaint", "Zgłoszenie spamu"),
                            ("repeated_soft_failure", "Powtarzające się miękkie odbicia"),
                            ("manual", "Ręczne dodanie"),
                        ],
                        max_length=32,
                    ),
                ),
                (
                    "source",
                    models.CharField(
                        choices=[
                            ("resend_webhook", "Webhook Resend"),
                            ("smtp_inline", "Odrzucenie SMTP w trakcie wysyłki"),
                            ("admin", "Panel administracyjny"),
                        ],
                        max_length=32,
                    ),
                ),
                ("suppressed_at", models.DateTimeField()),
                ("released_at", models.DateTimeField(blank=True, null=True)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "last_event",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="suppressions",
                        to="users.emailproviderevent",
                    ),
                ),
            ],
            options={
                "indexes": [
                    models.Index(
                        fields=["email", "released_at"], name="users_email_email_98ed26_idx"
                    )
                ],
            },
        ),
    ]
