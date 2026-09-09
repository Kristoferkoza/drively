import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0071_school_data_source_provenance"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolLead",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("school_name", models.CharField(max_length=200)),
                (
                    "city",
                    models.CharField(
                        choices=[
                            ("WARSAW", "Warszawa"),
                            ("TORUN", "Toruń"),
                            ("OTHER", "Inne miasto"),
                        ],
                        max_length=16,
                    ),
                ),
                ("city_other", models.CharField(blank=True, max_length=100)),
                ("contact_name", models.CharField(max_length=150)),
                ("phone", models.CharField(max_length=32)),
                ("email", models.EmailField(max_length=254)),
                (
                    "instructor_count",
                    models.CharField(
                        choices=[
                            ("SOLO", "1 instruktor"),
                            ("SMALL", "2–5 instruktorów"),
                            ("MEDIUM", "6–10 instruktorów"),
                            ("LARGE", "11 i więcej instruktorów"),
                        ],
                        max_length=16,
                    ),
                ),
                ("interests", models.JSONField(blank=True, default=list)),
                ("contact_consent", models.BooleanField()),
                ("marketing_consent", models.BooleanField(default=False)),
                (
                    "source",
                    models.CharField(
                        choices=[
                            ("ORGANIC", "Wejście organiczne"),
                            ("OUTBOUND", "Kontakt zespołu"),
                            ("REFERRAL", "Polecenie szkoły"),
                            ("PRINT", "Materiały drukowane"),
                        ],
                        default="ORGANIC",
                        max_length=16,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("NEW", "Nowe zgłoszenie"),
                            ("CONTACTED", "Podjęto kontakt"),
                            ("QUALIFIED", "Zakwalifikowana"),
                            ("COMMITTED", "Zadeklarowała wejście"),
                            ("ONBOARDED", "Konto utworzone"),
                            ("DECLINED", "Odmowa"),
                            ("UNRESPONSIVE", "Brak odpowiedzi"),
                        ],
                        default="NEW",
                        max_length=16,
                    ),
                ),
                (
                    "decline_reason",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("COMMISSION", "Prowizja"),
                            ("HAS_SYSTEM", "Ma już system"),
                            ("NO_TIME", "Brak czasu"),
                            ("NO_TRUST", "Brak zaufania"),
                            ("OTHER", "Inny powód"),
                        ],
                        max_length=16,
                    ),
                ),
                ("decline_note", models.CharField(blank=True, max_length=500)),
                ("team_notes", models.TextField(blank=True)),
                ("status_changed_at", models.DateTimeField(blank=True, null=True)),
                ("anonymized_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "assigned_to",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="assigned_school_leads",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "status_changed_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="changed_school_leads",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
                "indexes": [
                    models.Index(fields=["status", "-created_at"], name="school_lead_status_idx"),
                    models.Index(fields=["city", "-created_at"], name="school_lead_city_idx"),
                ],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(
                            models.Q(("status", "DECLINED"), _negated=True),
                            models.Q(("decline_reason", ""), _negated=True),
                            _connector="OR",
                        ),
                        name="school_lead_declined_needs_reason",
                    )
                ],
            },
        ),
    ]
