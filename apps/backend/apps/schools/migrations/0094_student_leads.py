import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("licensing", "0002_stabilize_index_names"),
        ("schools", "0093_funnelevent"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name="funnelevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("SEARCH_RESULTS", "Wyniki wyszukiwania"),
                    ("SEARCH_NO_RESULTS", "Wyszukiwanie bez wyników"),
                    ("SCHOOL_OPENED", "Otwarcie profilu szkoły"),
                    ("OFFER_OPENED", "Otwarcie oferty"),
                    ("LEAD_SUBMITTED", "Wysłanie zapytania do szkoły"),
                    ("CHECKOUT_STARTED", "Rozpoczęcie zapisu"),
                    ("ACCOUNT_CREATED", "Utworzenie konta"),
                    ("PAYMENT_STARTED", "Rozpoczęcie płatności"),
                    ("PAYMENT_SUCCEEDED", "Płatność zakończona"),
                    ("PAYMENT_ABANDONED", "Płatność porzucona"),
                ],
                max_length=32,
            ),
        ),
        migrations.CreateModel(
            name="StudentLead",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(max_length=100)),
                ("phone", models.CharField(blank=True, max_length=32)),
                ("email", models.EmailField(blank=True, max_length=254)),
                ("message", models.CharField(blank=True, max_length=1000)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("NEW", "Nowe zapytanie"),
                            ("CONTACTED", "Skontaktowano się"),
                            ("CLOSED", "Zamknięte"),
                        ],
                        default="NEW",
                        max_length=16,
                    ),
                ),
                ("handled_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="student_leads",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "handled_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="handled_student_leads",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="student_leads",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
                "indexes": [
                    models.Index(
                        fields=["school", "status", "-created_at"], name="student_lead_queue_idx"
                    )
                ],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(
                            models.Q(("phone", ""), _negated=True),
                            models.Q(("email", ""), _negated=True),
                            _connector="OR",
                        ),
                        name="student_lead_needs_one_channel",
                    )
                ],
            },
        ),
    ]
