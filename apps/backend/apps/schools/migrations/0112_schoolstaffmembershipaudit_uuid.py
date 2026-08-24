import uuid

from django.db import migrations, models


def populate_membership_audit_uuids(apps, schema_editor):
    SchoolStaffMembershipAudit = apps.get_model("schools", "SchoolStaffMembershipAudit")
    for entry in SchoolStaffMembershipAudit.objects.filter(uuid__isnull=True):
        entry.uuid = uuid.uuid4()
        entry.save(update_fields=["uuid"])


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0111_schoollead_marketing_consent_version"),
    ]

    operations = [
        # A single-step AddField with a callable default computes that default
        # once and bakes it into the column's SQL DEFAULT, so every existing row
        # would receive the same UUID and immediately violate the unique
        # constraint below. Same three-step shape as
        # apps/users/migrations/0003_user_uuid_and_avatar_url.py: add nullable,
        # backfill one value per row, then tighten to unique.
        migrations.AddField(
            model_name="schoolstaffmembershipaudit",
            name="uuid",
            field=models.UUIDField(blank=True, editable=False, null=True),
        ),
        migrations.RunPython(populate_membership_audit_uuids, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="schoolstaffmembershipaudit",
            name="uuid",
            field=models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
        ),
    ]
