import uuid

import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0001_initial"),
        ("schools", "0022_remove_schoolcourseextra_quantity_step"),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolService",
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
                ("name", models.CharField(max_length=160)),
                ("description", models.CharField(blank=True, max_length=500)),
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
                        default="OTHER",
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
                        default="MANUAL_FULFILLMENT",
                        max_length=40,
                    ),
                ),
                ("course_addon_price", models.PositiveIntegerField(default=0)),
                ("standalone_price", models.PositiveIntegerField(default=0)),
                ("unit_label", models.CharField(default="szt.", max_length=32)),
                (
                    "min_quantity",
                    models.PositiveSmallIntegerField(
                        default=1,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(100),
                        ],
                    ),
                ),
                (
                    "max_quantity",
                    models.PositiveSmallIntegerField(
                        default=1,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(100),
                        ],
                    ),
                ),
                (
                    "course_addon_discount_rules",
                    models.JSONField(blank=True, default=list),
                ),
                (
                    "standalone_discount_rules",
                    models.JSONField(blank=True, default=list),
                ),
                ("available_as_course_addon", models.BooleanField(default=False)),
                ("available_standalone", models.BooleanField(default=True)),
                ("is_active", models.BooleanField(default=True)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "categories",
                    models.ManyToManyField(
                        blank=True,
                        related_name="school_services",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="services",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("school__name", "sort_order", "name"),
            },
        ),
        migrations.AddConstraint(
            model_name="schoolservice",
            constraint=models.UniqueConstraint(
                fields=("school", "name"),
                name="uniq_school_service_name",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolservice",
            index=models.Index(fields=["uuid"], name="school_service_uuid_idx"),
        ),
        migrations.AddIndex(
            model_name="schoolservice",
            index=models.Index(
                fields=["school", "is_active"],
                name="school_service_active_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolservice",
            index=models.Index(
                fields=["service_type", "is_active"],
                name="school_service_type_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolservice",
            index=models.Index(
                fields=["available_as_course_addon", "available_standalone"],
                name="service_visibility_idx",
            ),
        ),
    ]
