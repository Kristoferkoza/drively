import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0055_school_staff_membership_status"),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolStaffMembershipAudit",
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
                    "action",
                    models.CharField(
                        choices=[("STATE_CHANGED", "Zmiana stanu członkostwa")],
                        default="STATE_CHANGED",
                        max_length=20,
                    ),
                ),
                (
                    "from_status",
                    models.CharField(
                        choices=[
                            ("invited", "Zaproszony"),
                            ("pending", "Oczekujący"),
                            ("active", "Aktywny"),
                            ("suspended", "Zawieszony"),
                            ("revoked", "Odwołany"),
                        ],
                        max_length=20,
                    ),
                ),
                (
                    "to_status",
                    models.CharField(
                        choices=[
                            ("invited", "Zaproszony"),
                            ("pending", "Oczekujący"),
                            ("active", "Aktywny"),
                            ("suspended", "Zawieszony"),
                            ("revoked", "Odwołany"),
                        ],
                        max_length=20,
                    ),
                ),
                ("reason", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "actor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="school_staff_membership_audit_entries",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "membership",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="audit_log",
                        to="schools.schoolstaffmembership",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="schoolstaffmembershipaudit",
            index=models.Index(
                fields=["membership", "-created_at"],
                name="staff_membership_audit_idx",
            ),
        ),
    ]
