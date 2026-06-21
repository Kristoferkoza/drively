import uuid

import django.core.validators
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("licensing", "0001_initial"),
        ("payments", "0023_school_service_product"),
        ("schools", "0023_school_services_catalog"),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolServiceOrder",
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
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        unique=True,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PAID", "Opłacone"),
                            ("CANCELLED", "Anulowane"),
                            ("REFUNDED", "Zwrócone"),
                        ],
                        default="PAID",
                        max_length=20,
                    ),
                ),
                (
                    "service_type",
                    models.CharField(
                        choices=[
                            ("DRIVING_HOURS", "Jazdy"),
                            ("EXAM_CAR_RENTAL", "Pojazd na egzamin"),
                            ("MEDICAL_EXAM", "Badania lekarskie"),
                            ("PSYCHOLOGICAL_EXAM", "Badania psychologiczne"),
                            ("FIRST_AID", "Pierwsza pomoc"),
                            ("E_LEARNING", "E-learning"),
                            ("MATERIALS", "Materiały"),
                            ("VEHICLE_RENTAL", "Wypożyczenie pojazdu"),
                            ("GEAR_RENTAL", "Wypożyczenie wyposażenia"),
                            ("STORAGE", "Przechowywanie"),
                            ("ADMIN_FEE", "Opłata organizacyjna"),
                            ("OTHER", "Inna usługa"),
                        ],
                        max_length=40,
                    ),
                ),
                (
                    "fulfillment_type",
                    models.CharField(
                        choices=[
                            ("MANUAL_FULFILLMENT", "Ręczna realizacja"),
                            ("DRIVING_HOUR_BALANCE", "Saldo godzin jazdy"),
                            ("SCHEDULED_APPOINTMENT", "Umówiony termin"),
                            ("RENTAL_RESERVATION", "Rezerwacja wypożyczenia"),
                            ("DOCUMENT_SERVICE", "Obsługa dokumentu"),
                            ("NONE", "Bez realizacji"),
                        ],
                        max_length=40,
                    ),
                ),
                (
                    "quantity",
                    models.PositiveSmallIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(100),
                        ],
                    ),
                ),
                ("unit_label", models.CharField(default="szt.", max_length=32)),
                ("unit_price", models.PositiveIntegerField(default=0)),
                ("total_amount", models.PositiveIntegerField(default=0)),
                ("source_label", models.CharField(blank=True, max_length=180)),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="school_service_order",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="service_orders",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "service",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="orders",
                        to="schools.schoolservice",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="school_service_orders",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-paid_at", "-created_at"),
            },
        ),
        migrations.CreateModel(
            name="DrivingHourBalance",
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
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        unique=True,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("ACTIVE", "Aktywne"),
                            ("USED_UP", "Wykorzystane"),
                            ("CANCELLED", "Anulowane"),
                        ],
                        default="ACTIVE",
                        max_length=20,
                    ),
                ),
                (
                    "purchased_units",
                    models.PositiveSmallIntegerField(
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(100),
                        ],
                    ),
                ),
                ("used_units", models.PositiveSmallIntegerField(default=0)),
                ("unit_label", models.CharField(default="godz.", max_length=32)),
                ("expires_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "category",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="driving_hour_balances",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driving_hour_balances",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "service",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="driving_hour_balances",
                        to="schools.schoolservice",
                    ),
                ),
                (
                    "service_order",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driving_hour_balance",
                        to="schools.schoolserviceorder",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driving_hour_balances",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("school__name", "user__email", "-created_at"),
            },
        ),
        migrations.AlterField(
            model_name="drivinglesson",
            name="enrollment",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="driving_lessons",
                to="schools.courseenrollment",
            ),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="driving_hour_balance",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="driving_lessons",
                to="schools.drivinghourbalance",
            ),
        ),
        migrations.AddConstraint(
            model_name="drivinghourbalance",
            constraint=models.CheckConstraint(
                condition=models.Q(("used_units__lte", models.F("purchased_units"))),
                name="dh_balance_units_lte_paid",
            ),
        ),
        migrations.AddConstraint(
            model_name="drivinglesson",
            constraint=models.CheckConstraint(
                condition=(
                    models.Q(
                        ("driving_hour_balance__isnull", True),
                        ("enrollment__isnull", False),
                    )
                    | models.Q(
                        ("driving_hour_balance__isnull", False),
                        ("enrollment__isnull", True),
                    )
                ),
                name="driving_lesson_single_source",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolserviceorder",
            index=models.Index(
                fields=["user", "status", "created_at"],
                name="service_order_user_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolserviceorder",
            index=models.Index(
                fields=["school", "status", "created_at"],
                name="service_order_school_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolserviceorder",
            index=models.Index(
                fields=["service", "status"],
                name="service_order_service_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolserviceorder",
            index=models.Index(
                fields=["fulfillment_type", "status"],
                name="service_order_fulfill_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="drivinghourbalance",
            index=models.Index(
                fields=["user", "status"],
                name="dh_balance_user_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="drivinghourbalance",
            index=models.Index(
                fields=["school", "status"],
                name="dh_balance_school_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="drivinghourbalance",
            index=models.Index(
                fields=["service", "status"],
                name="dh_balance_service_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="drivinghourbalance",
            index=models.Index(
                fields=["category", "status"],
                name="dh_balance_category_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="drivinglesson",
            index=models.Index(
                fields=["driving_hour_balance", "status"],
                name="driving_lesson_balance_idx",
            ),
        ),
    ]
