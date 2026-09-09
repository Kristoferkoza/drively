import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("common", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="SupportReport",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "surface",
                    models.CharField(
                        choices=[
                            ("WEB_APP", "Panel na webie"),
                            ("WEB_PUBLIC", "Strona publiczna"),
                            ("MOBILE", "Aplikacja mobilna"),
                        ],
                        max_length=16,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("NEW", "Nowe"),
                            ("IN_REVIEW", "W obsłudze"),
                            ("RESOLVED", "Rozwiązane"),
                            ("REJECTED", "Odrzucone"),
                        ],
                        default="NEW",
                        max_length=16,
                    ),
                ),
                ("subject", models.CharField(max_length=160)),
                ("message", models.TextField()),
                ("contact_email", models.EmailField(blank=True, max_length=254)),
                ("app_version", models.CharField(blank=True, max_length=32)),
                ("route", models.CharField(blank=True, max_length=200)),
                ("correlation_id", models.CharField(blank=True, max_length=64)),
                ("first_responded_at", models.DateTimeField(blank=True, null=True)),
                ("resolution_note", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "handled_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="handled_support_reports",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "reporter",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="support_reports",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
                "indexes": [
                    models.Index(
                        fields=["status", "created_at"], name="common_supp_status_7ba7a5_idx"
                    ),
                    models.Index(
                        fields=["reporter", "status"], name="common_supp_reporte_801dbe_idx"
                    ),
                ],
                "constraints": [
                    models.CheckConstraint(
                        condition=models.Q(
                            ("reporter__isnull", False),
                            models.Q(("contact_email", ""), _negated=True),
                            _connector="OR",
                        ),
                        name="support_report_anonymous_has_contact",
                    )
                ],
            },
        ),
    ]
