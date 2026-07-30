import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0091_uniq_active_enrollment_per_offer"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolcourseoffer",
            name="next_course_start",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolcourseoffer",
            name="price_source",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SCHOOL_PANEL", "Szkoła podała w panelu"),
                    ("PRICE_LIST", "Z cennika szkoły"),
                    ("PHONE_CONFIRMED", "Potwierdzone telefonicznie"),
                    ("IMPORTED", "Z importu danych"),
                ],
                default="",
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="schoolcourseoffer",
            name="verified_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolcourseoffer",
            name="verified_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="verified_course_offers",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.CreateModel(
            name="SchoolCourseOfferScope",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                (
                    "item",
                    models.CharField(
                        choices=[
                            ("INTERNAL_EXAM", "Egzamin wewnętrzny"),
                            ("LEARNING_MATERIALS", "Materiały do nauki"),
                            ("MEDICAL_EXAM", "Badanie lekarskie"),
                            ("STATE_EXAM_FEE", "Opłata za egzamin państwowy"),
                            ("WORD_ROUTES", "Jazdy po trasach egzaminacyjnych"),
                            ("CAR_PICKUP", "Podstawianie auta pod wskazany adres"),
                        ],
                        max_length=32,
                    ),
                ),
                ("is_included", models.BooleanField()),
                ("note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "course_offer",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="scope_items",
                        to="schools.schoolcourseoffer",
                    ),
                ),
            ],
            options={
                "ordering": ("course_offer", "item"),
                "constraints": [
                    models.UniqueConstraint(
                        fields=("course_offer", "item"), name="unique_course_offer_scope_item"
                    )
                ],
            },
        ),
    ]
