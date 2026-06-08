import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0007_school_announcement"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CourseRequirementStatus",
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
                ("pkk_number", models.CharField(blank=True, max_length=32)),
                ("pkk_completed", models.BooleanField(default=False)),
                ("medical_certificate_completed", models.BooleanField(default=False)),
                ("guardian_consent_completed", models.BooleanField(default=False)),
                ("theory_completed", models.BooleanField(default=False)),
                ("theory_passed_in_word", models.BooleanField(default=False)),
                ("first_aid_completed", models.BooleanField(default=False)),
                ("internal_exam_required", models.BooleanField(default=True)),
                ("internal_theory_exam_passed", models.BooleanField(default=False)),
                ("internal_practical_exam_passed", models.BooleanField(default=False)),
                ("notes", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "enrollment",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="requirement_status",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "updated_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="updated_course_requirements",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name": "course requirement status",
                "verbose_name_plural": "course requirement statuses",
                "indexes": [
                    models.Index(fields=["enrollment"], name="course_req_enroll_idx"),
                ],
            },
        ),
        migrations.CreateModel(
            name="CourseDocument",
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
                    "type",
                    models.CharField(
                        choices=[
                            ("PKK", "Profil Kandydata na Kierowcę"),
                            ("MEDICAL_CERTIFICATE", "Orzeczenie lekarskie"),
                            ("GUARDIAN_CONSENT", "Zgoda rodzica lub opiekuna"),
                            ("OTHER", "Inny dokument"),
                        ],
                        max_length=32,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("MISSING", "Brak"),
                            ("PENDING", "Do weryfikacji"),
                            ("ACCEPTED", "Zaakceptowany"),
                            ("REJECTED", "Odrzucony"),
                        ],
                        default="MISSING",
                        max_length=20,
                    ),
                ),
                ("document_number", models.CharField(blank=True, max_length=64)),
                ("note", models.CharField(blank=True, max_length=255)),
                ("verified_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "enrollment",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="documents",
                        to="schools.courseenrollment",
                    ),
                ),
                (
                    "verified_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="verified_course_documents",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("type", "id"),
                "indexes": [
                    models.Index(
                        fields=["enrollment", "type"],
                        name="course_doc_enroll_idx",
                    ),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("enrollment", "type"),
                        name="uniq_course_doc_type",
                    ),
                ],
            },
        ),
    ]
