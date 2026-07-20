from django.db import migrations

# Mirrors apps.schools.permissions.resolve_role_attributes. Migrations stay
# self-contained (no app imports), so the tier keys are duplicated here; the
# parity test on resolve_role_attributes guards the shared logic.
_OWNER_KEYS = (
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageFinances",
    "canEditSchoolSettings",
    "canManageLessons",
)
_MANAGER_KEYS = ("canManageStaff", "canManageFinances", "canEditSchoolSettings")
_OFFICE_KEYS = ("canManageStudents", "canManageDocuments", "canManageLessons")
_ATTRIBUTE_FIELDS = ["is_owner", "is_manager", "is_office", "is_instructor"]


def backfill_role_attributes(apps, schema_editor):
    """Derive is_* from each membership's permission preset — parity with the web
    role heuristic, granting no new access (attributes are unused for authz)."""
    Membership = apps.get_model("schools", "SchoolStaffMembership")
    db_alias = schema_editor.connection.alias

    for membership in Membership.objects.using(db_alias).all():
        perms = membership.permissions or {}
        membership.is_owner = all(bool(perms.get(key)) for key in _OWNER_KEYS)
        membership.is_manager = any(bool(perms.get(key)) for key in _MANAGER_KEYS)
        membership.is_office = any(bool(perms.get(key)) for key in _OFFICE_KEYS)
        membership.is_instructor = bool(perms.get("canTeachLessons"))
        membership.save(update_fields=_ATTRIBUTE_FIELDS)


def clear_role_attributes(apps, schema_editor):
    Membership = apps.get_model("schools", "SchoolStaffMembership")
    db_alias = schema_editor.connection.alias
    Membership.objects.using(db_alias).update(
        is_owner=False,
        is_manager=False,
        is_office=False,
        is_instructor=False,
    )


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0065_schoolstaffmembership_is_instructor_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_role_attributes, clear_role_attributes),
    ]
