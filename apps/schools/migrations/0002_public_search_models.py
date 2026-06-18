# Generated for public driving school search.

import uuid

import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0001_initial"),
        ("schools", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="slug",
            field=models.SlugField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="description",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="website",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="image_url",
            field=models.URLField(blank=True),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="opening_hours",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="rating",
            field=models.DecimalField(decimal_places=2, default=0, max_digits=3),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="review_count",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="pass_rate",
            field=models.PositiveSmallIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="registry_number",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="registry_authority",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="registry_verified_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="drivingschool",
            name="is_registry_verified",
            field=models.BooleanField(default=False),
        ),
        migrations.CreateModel(
            name="SchoolCourseOffer",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(blank=True, max_length=255)),
                ("base_price", models.PositiveIntegerField(default=0)),
                ("theory_hours", models.PositiveSmallIntegerField(default=30)),
                ("practice_hours", models.PositiveSmallIntegerField(default=30)),
                ("installments_available", models.BooleanField(default=True)),
                ("is_active", models.BooleanField(default=True)),
                ("accepts_enrollments", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="school_course_offers",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="course_offers",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={"ordering": ("school__name", "category__display_order", "base_price")},
        ),
        migrations.CreateModel(
            name="SchoolCourseExtra",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(max_length=120)),
                ("description", models.CharField(blank=True, max_length=255)),
                ("price", models.PositiveIntegerField(default=0)),
                ("is_active", models.BooleanField(default=True)),
                (
                    "course_offer",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="extras",
                        to="schools.schoolcourseoffer",
                    ),
                ),
            ],
            options={"ordering": ("name",)},
        ),
        migrations.CreateModel(
            name="SchoolInstructor",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(max_length=255)),
                ("avatar_url", models.URLField(blank=True)),
                ("rating", models.DecimalField(decimal_places=2, default=0, max_digits=3)),
                ("experience_years", models.PositiveSmallIntegerField(default=0)),
                ("categories", models.JSONField(blank=True, default=list)),
                ("is_active", models.BooleanField(default=True)),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="instructors",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={"ordering": ("name",)},
        ),
        migrations.CreateModel(
            name="SchoolVehicle",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("brand", models.CharField(max_length=120)),
                ("model", models.CharField(max_length=120)),
                ("year", models.PositiveSmallIntegerField()),
                ("is_active", models.BooleanField(default=True)),
                (
                    "license_category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="school_vehicles",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="vehicles",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={"ordering": ("license_category__display_order", "brand", "model")},
        ),
        migrations.CreateModel(
            name="SchoolReview",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("author_name", models.CharField(max_length=255)),
                ("author_avatar_url", models.URLField(blank=True)),
                (
                    "rating",
                    models.PositiveSmallIntegerField(
                        default=5,
                        validators=[
                            django.core.validators.MinValueValidator(1),
                            django.core.validators.MaxValueValidator(5),
                        ],
                    ),
                ),
                ("date", models.DateField()),
                ("comment", models.TextField(blank=True)),
                ("is_public", models.BooleanField(default=True)),
                (
                    "category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="school_reviews",
                        to="licensing.licensecategory",
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="reviews",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={"ordering": ("-date", "-id")},
        ),
        migrations.AddIndex(
            model_name="drivingschool",
            index=models.Index(
                fields=["is_active", "is_registry_verified"], name="schools_dri_is_acti_3ae920_idx"
            ),
        ),
        migrations.AddIndex(
            model_name="schoolcourseoffer",
            index=models.Index(fields=["uuid"], name="schools_sch_uuid_7106a3_idx"),
        ),
        migrations.AddIndex(
            model_name="schoolcourseoffer",
            index=models.Index(
                fields=["is_active", "accepts_enrollments"], name="schools_sch_is_acti_1000e0_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="schoolcourseoffer",
            constraint=models.UniqueConstraint(
                fields=("school", "category"), name="unique_school_course_offer_category"
            ),
        ),
    ]
