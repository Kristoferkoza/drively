import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0092_offer_verification"),
    ]

    operations = [
        migrations.CreateModel(
            name="FunnelEvent",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "event_type",
                    models.CharField(
                        choices=[
                            ("SEARCH_RESULTS", "Wyniki wyszukiwania"),
                            ("SEARCH_NO_RESULTS", "Wyszukiwanie bez wyników"),
                            ("SCHOOL_OPENED", "Otwarcie profilu szkoły"),
                            ("OFFER_OPENED", "Otwarcie oferty"),
                            ("CHECKOUT_STARTED", "Rozpoczęcie zapisu"),
                            ("ACCOUNT_CREATED", "Utworzenie konta"),
                            ("PAYMENT_STARTED", "Rozpoczęcie płatności"),
                            ("PAYMENT_SUCCEEDED", "Płatność zakończona"),
                            ("PAYMENT_ABANDONED", "Płatność porzucona"),
                        ],
                        max_length=32,
                    ),
                ),
                ("occurred_at", models.DateTimeField()),
                ("is_authenticated", models.BooleanField(default=False)),
                ("session_key", models.CharField(max_length=64)),
                ("category", models.CharField(blank=True, max_length=8)),
                ("dedupe_key", models.CharField(max_length=128, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "school",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="funnel_events",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-occurred_at", "-id"),
                "indexes": [
                    models.Index(
                        fields=["event_type", "occurred_at"], name="funnel_event_type_time_idx"
                    ),
                    models.Index(fields=["school", "occurred_at"], name="funnel_event_school_idx"),
                    models.Index(
                        fields=["session_key", "occurred_at"], name="funnel_event_session_idx"
                    ),
                ],
            },
        ),
    ]
