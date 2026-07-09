import uuid

import django.db.models.deletion
from django.db import migrations, models
from django.db.models import Q


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0018_stabilize_index_names"),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolCourseVariant",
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
                    "variant_type",
                    models.CharField(
                        choices=[
                            ("STANDARD", "Standardowy"),
                            ("E_LEARNING", "E-learning"),
                            ("WEEKEND", "Weekendowy"),
                            ("MORNING", "Poranny"),
                            ("AFTERNOON", "Popołudniowy"),
                            ("EVENING", "Wieczorowy"),
                            ("EXPRESS", "Ekspresowy"),
                            ("INDIVIDUAL", "Indywidualny"),
                            ("EXTENDED", "Rozszerzony"),
                            ("AUTOMATIC", "Automat"),
                            ("LANGUAGE", "Językowy"),
                            ("PRACTICE_ONLY", "Tylko praktyka"),
                            ("REFRESHER", "Jazdy doszkalające"),
                        ],
                        default="STANDARD",
                        max_length=32,
                    ),
                ),
                ("name", models.CharField(max_length=120)),
                ("description", models.CharField(blank=True, max_length=255)),
                ("price", models.PositiveIntegerField(default=0)),
                ("theory_hours", models.PositiveSmallIntegerField(default=30)),
                ("practice_hours", models.PositiveSmallIntegerField(default=30)),
                ("sort_order", models.PositiveSmallIntegerField(default=0)),
                ("is_default", models.BooleanField(default=False)),
                ("is_active", models.BooleanField(default=True)),
                ("accepts_enrollments", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "course_offer",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="variants",
                        to="schools.schoolcourseoffer",
                    ),
                ),
            ],
            options={
                "ordering": (
                    "course_offer__category__display_order",
                    "sort_order",
                    "price",
                    "name",
                ),
            },
        ),
        migrations.AddConstraint(
            model_name="schoolcoursevariant",
            constraint=models.UniqueConstraint(
                fields=("course_offer", "name"),
                name="uniq_course_variant_name",
            ),
        ),
        migrations.AddConstraint(
            model_name="schoolcoursevariant",
            constraint=models.UniqueConstraint(
                condition=Q(("is_default", True)),
                fields=("course_offer",),
                name="uniq_default_course_variant",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolcoursevariant",
            index=models.Index(
                fields=["course_offer", "variant_type"],
                name="course_variant_type_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolcoursevariant",
            index=models.Index(
                fields=["is_active", "accepts_enrollments"],
                name="course_variant_public_idx",
            ),
        ),
    ]
