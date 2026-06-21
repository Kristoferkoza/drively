import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0028_remove_refresher_course_variant_choice"),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolCourseTheoryOption",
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
                    "mode",
                    models.CharField(
                        choices=[
                            ("ONLINE", "Teoria zdalna"),
                            ("ON_SITE", "Teoria stacjonarna"),
                            ("NONE", "Brak teorii"),
                        ],
                        default="ONLINE",
                        max_length=16,
                    ),
                ),
                ("name", models.CharField(max_length=120)),
                ("description", models.CharField(blank=True, max_length=255)),
                ("price_delta", models.IntegerField(default=0)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("is_default", models.BooleanField(default=False)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "course_offer",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="theory_options",
                        to="schools.schoolcourseoffer",
                    ),
                ),
            ],
            options={
                "ordering": (
                    "course_offer__category__display_order",
                    "sort_order",
                    "name",
                ),
            },
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="theory_mode",
            field=models.CharField(
                choices=[
                    ("ONLINE", "Teoria zdalna"),
                    ("ON_SITE", "Teoria stacjonarna"),
                    ("NONE", "Brak teorii"),
                ],
                default="ONLINE",
                max_length=16,
            ),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="theory_mode_label",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="theory_price_delta",
            field=models.IntegerField(default=0),
        ),
        migrations.AddConstraint(
            model_name="schoolcoursetheoryoption",
            constraint=models.UniqueConstraint(
                fields=("course_offer", "mode"),
                name="uniq_course_theory_option_mode",
            ),
        ),
        migrations.AddConstraint(
            model_name="schoolcoursetheoryoption",
            constraint=models.UniqueConstraint(
                condition=models.Q(is_default=True),
                fields=("course_offer",),
                name="uniq_default_course_theory_option",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolcoursetheoryoption",
            index=models.Index(
                fields=["course_offer", "mode"],
                name="course_theory_mode_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolcoursetheoryoption",
            index=models.Index(fields=["is_active"], name="course_theory_active_idx"),
        ),
    ]
