import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0016_promotion_codes"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentComplaint",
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
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "complaint_type",
                    models.CharField(
                        choices=[
                            ("REFUND_REQUEST", "Prośba o zwrot"),
                            ("ACCESS_PROBLEM", "Problem z dostępem"),
                            ("INVOICE_REQUEST", "Prośba o dokument sprzedaży"),
                            ("OTHER", "Inna sprawa"),
                        ],
                        default="OTHER",
                        max_length=32,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("NEW", "Nowa"),
                            ("IN_REVIEW", "W weryfikacji"),
                            ("RESOLVED", "Rozwiązana"),
                            ("REJECTED", "Odrzucona"),
                            ("CANCELLED", "Anulowana"),
                        ],
                        default="NEW",
                        max_length=24,
                    ),
                ),
                ("subject", models.CharField(max_length=160)),
                ("message", models.TextField()),
                ("contact_email", models.EmailField(blank=True, max_length=254)),
                ("requested_amount", models.PositiveIntegerField(blank=True, null=True)),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("resolved_at", models.DateTimeField(blank=True, null=True)),
                ("resolution_note", models.TextField(blank=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="complaints",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_complaints",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AddIndex(
            model_name="paymentcomplaint",
            index=models.Index(
                fields=["user", "status"],
                name="payments_pa_user_id_940fd6_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcomplaint",
            index=models.Index(
                fields=["checkout_session", "status"],
                name="payments_pa_checkou_4755bf_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcomplaint",
            index=models.Index(
                fields=["status", "created_at"],
                name="payments_pa_status_651e96_idx",
            ),
        ),
    ]
