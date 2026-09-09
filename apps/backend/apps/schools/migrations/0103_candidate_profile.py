import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0102_more_tenant_floors"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="CandidateProfile",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("category", models.CharField(max_length=16)),
                ("pkk_number", models.CharField(blank=True, max_length=32)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("AWAITING", "Oczekuje na nadanie"),
                            ("AVAILABLE", "Wolny"),
                            ("BLOCKED", "Zajęty przez szkołę"),
                            ("ARCHIVED", "Zarchiwizowany"),
                        ],
                        default="AWAITING",
                        max_length=16,
                    ),
                ),
                ("issued_at", models.DateField(blank=True, null=True)),
                ("blocked_at", models.DateTimeField(blank=True, null=True)),
                ("released_at", models.DateTimeField(blank=True, null=True)),
                ("archived_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "blocked_by_school",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="blocked_candidate_profiles",
                        to="schools.drivingschool",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="candidate_profiles",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name": "candidate profile",
                "verbose_name_plural": "candidate profiles",
                "indexes": [
                    models.Index(fields=["user", "status"], name="schools_can_user_id_f7eca9_idx"),
                    models.Index(
                        fields=["blocked_by_school", "status"],
                        name="schools_can_blocked_a5cf37_idx",
                    ),
                ],
                "constraints": [
                    models.UniqueConstraint(
                        condition=models.Q(("status", "ARCHIVED"), _negated=True),
                        fields=("user", "category"),
                        name="uniq_live_candidate_profile_per_category",
                    )
                ],
            },
        ),
    ]
