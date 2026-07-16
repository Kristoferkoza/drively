from django.conf import settings
from django.db import migrations, models


def backfill_status_from_is_active(apps, schema_editor):
    SchoolStaffMembership = apps.get_model("schools", "SchoolStaffMembership")
    SchoolStaffMembership.objects.filter(is_active=True).update(status="active")
    SchoolStaffMembership.objects.filter(is_active=False).update(status="suspended")


def restore_is_active_from_status(apps, schema_editor):
    SchoolStaffMembership = apps.get_model("schools", "SchoolStaffMembership")
    SchoolStaffMembership.objects.filter(status="active").update(is_active=True)
    SchoolStaffMembership.objects.exclude(status="active").update(is_active=False)


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0054_driving_school_slug_backfill_unique"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="status",
            field=models.CharField(
                choices=[
                    ("invited", "Zaproszony"),
                    ("pending", "Oczekujący"),
                    ("active", "Aktywny"),
                    ("suspended", "Zawieszony"),
                    ("revoked", "Odwołany"),
                ],
                default="active",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="invited_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=models.SET_NULL,
                related_name="sent_school_staff_invitations",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="invited_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="revoked_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.RunPython(
            backfill_status_from_is_active,
            restore_is_active_from_status,
        ),
        migrations.RemoveIndex(
            model_name="schoolstaffmembership",
            name="schools_sch_user_id_e7bc4e_idx",
        ),
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="is_active",
        ),
        migrations.AddIndex(
            model_name="schoolstaffmembership",
            index=models.Index(fields=["user", "status"], name="schools_sch_user_id_e5a716_idx"),
        ),
    ]
