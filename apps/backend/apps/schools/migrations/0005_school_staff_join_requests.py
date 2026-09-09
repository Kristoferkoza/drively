import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

import apps.schools.models

JOIN_CODE_LENGTH = 10


def generate_join_code(existing_codes):
    while True:
        join_code = uuid.uuid4().hex[:JOIN_CODE_LENGTH].upper()
        if join_code not in existing_codes:
            existing_codes.add(join_code)
            return join_code


def backfill_school_join_codes(apps, _schema_editor):
    DrivingSchool = apps.get_model("schools", "DrivingSchool")

    existing_codes = set(
        DrivingSchool.objects.exclude(join_code__isnull=True)
        .exclude(join_code="")
        .values_list("join_code", flat=True)
    )

    schools_without_join_code = DrivingSchool.objects.filter(
        models.Q(join_code__isnull=True) | models.Q(join_code="")
    )

    for school in schools_without_join_code.iterator():
        school.join_code = generate_join_code(existing_codes)
        school.save(update_fields=["join_code"])


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0004_coursepayment_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="join_code",
            field=models.CharField(blank=True, max_length=10, null=True),
        ),
        migrations.RunPython(backfill_school_join_codes, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="drivingschool",
            name="join_code",
            field=models.CharField(
                default=apps.schools.models.generate_school_join_code,
                max_length=10,
                unique=True,
            ),
        ),
        migrations.AddIndex(
            model_name="drivingschool",
            index=models.Index(fields=["join_code"], name="schools_ds_join_code_idx"),
        ),
        migrations.CreateModel(
            name="SchoolStaffJoinRequest",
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
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Oczekujące"),
                            ("APPROVED", "Zaakceptowane"),
                            ("REJECTED", "Odrzucone"),
                        ],
                        default="PENDING",
                        max_length=20,
                    ),
                ),
                ("requested_at", models.DateTimeField(auto_now_add=True)),
                ("responded_at", models.DateTimeField(blank=True, null=True)),
                (
                    "reviewed_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="reviewed_school_staff_join_requests",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="staff_join_requests",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="school_staff_join_requests",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-requested_at",),
                "indexes": [
                    models.Index(
                        fields=["school", "status", "requested_at"],
                        name="school_join_school_status_idx",
                    ),
                    models.Index(
                        fields=["user", "status"],
                        name="school_join_user_status_idx",
                    ),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        condition=models.Q(("status", "PENDING")),
                        fields=("user", "school"),
                        name="unique_pending_staff_join_req",
                    ),
                ],
            },
        ),
    ]
