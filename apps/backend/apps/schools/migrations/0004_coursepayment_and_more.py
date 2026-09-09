import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0003_course_enrollment_checkout_fields"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CoursePayment",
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
                ("amount", models.PositiveIntegerField()),
                ("provider", models.CharField(default="MOCK", max_length=32)),
                ("provider_reference", models.CharField(max_length=64, unique=True)),
                (
                    "status",
                    models.CharField(
                        choices=[("SUCCEEDED", "Opłacona"), ("FAILED", "Odrzucona")],
                        default="SUCCEEDED",
                        max_length=20,
                    ),
                ),
                ("failure_reason", models.CharField(blank=True, max_length=255)),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.AddField(
            model_name="coursepayment",
            name="course_offer",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="course_payments",
                to="schools.schoolcourseoffer",
            ),
        ),
        migrations.AddField(
            model_name="coursepayment",
            name="enrollment",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="payment",
                to="schools.courseenrollment",
            ),
        ),
        migrations.AddField(
            model_name="coursepayment",
            name="user",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name="course_payments",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddIndex(
            model_name="coursepayment",
            index=models.Index(fields=["user", "status"], name="schools_cou_user_id_43cbda_idx"),
        ),
        migrations.AddIndex(
            model_name="coursepayment",
            index=models.Index(
                fields=["provider_reference"], name="schools_cou_provide_5f5c13_idx"
            ),
        ),
    ]
