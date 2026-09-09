import uuid

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0060_lesson_documentation_destroyed_action"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="all_branches",
            field=models.BooleanField(default=True),
        ),
        migrations.CreateModel(
            name="Branch",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("name", models.CharField(max_length=255)),
                ("street", models.CharField(blank=True, max_length=255)),
                ("postal_code", models.CharField(blank=True, max_length=16)),
                ("city", models.CharField(blank=True, max_length=120)),
                (
                    "latitude",
                    models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True),
                ),
                (
                    "longitude",
                    models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True),
                ),
                ("is_default", models.BooleanField(default=False)),
                ("is_active", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="branches",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "branches",
                "ordering": ("school_id", "name"),
            },
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="branches",
            field=models.ManyToManyField(
                blank=True, related_name="staff_memberships", to="schools.branch"
            ),
        ),
        migrations.AddIndex(
            model_name="branch",
            index=models.Index(
                fields=["school", "is_active"], name="schools_bra_school__bbafae_idx"
            ),
        ),
        migrations.AddConstraint(
            model_name="branch",
            constraint=models.UniqueConstraint(
                condition=models.Q(("is_default", True)),
                fields=("school",),
                name="unique_default_branch_per_school",
            ),
        ),
    ]
