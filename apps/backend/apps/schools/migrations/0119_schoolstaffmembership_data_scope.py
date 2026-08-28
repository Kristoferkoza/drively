from django.db import migrations, models

# Mirrors apps.schools.permissions.resolve_role_attributes as it stood before
# the inferred role tier was removed. Migrations stay self-contained (no app
# imports), and here that is not merely convention: the functions this logic
# copies are deleted later in the same change, so importing them would make this
# migration unreplayable on a fresh database.
_OWNER_KEYS = (
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageFinances",
    "canEditSchoolSettings",
    "canManageLessons",
)
_MANAGER_KEYS = ("canManageStaff", "canManageFinances", "canEditSchoolSettings")
_OFFICE_KEYS = ("canManageStudents", "canManageDocuments", "canManageLessons")


def backfill_data_scope(apps, schema_editor):
    """Derive each membership's data scope from the role tier it resolved to.

    Never from ``all_branches``: that column defaults to True, so reading it
    here would promote every existing instructor to the whole school, which is
    the single most damaging mistake available in this change.

    A membership no tier described (a hand-assembled map holding, say, only
    ``canViewStudents``) becomes OWN. That is deliberately not a 1:1 parity with
    today, because today is self-contradictory: four call sites hand such a
    membership the entire school while three others hand it nothing. Closing it
    to OWN is the owner's decision (2026-08-27) and it shuts the wider half.
    """
    Membership = apps.get_model("schools", "SchoolStaffMembership")
    db_alias = schema_editor.connection.alias

    for membership in Membership.objects.using(db_alias).iterator():
        perms = membership.permissions or {}
        is_owner = all(perms.get(key) for key in _OWNER_KEYS)
        is_manager = any(perms.get(key) for key in _MANAGER_KEYS)
        is_office = any(perms.get(key) for key in _OFFICE_KEYS)

        if not membership.all_branches:
            # An explicit branch restriction outranks the role tier. The two
            # engines disagreed about this: ``visible_to`` handed an owner the
            # whole school before it ever looked at branches, while
            # ``apply_branch_scope`` narrowed the same person's vehicle list.
            # Taking the narrower reading keeps every restriction anyone
            # deliberately set, and widening it later is one field edit.
            scope = "branches"
        elif is_owner or is_manager or is_office:
            scope = "school"
        else:
            scope = "own"

        membership.data_scope = scope
        membership.save(update_fields=["data_scope"])


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0118_drivinglesson_scheduled_backdated_at_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="data_scope",
            field=models.CharField(
                choices=[
                    ("own", "Tylko własne"),
                    ("branches", "Wybrane oddziały"),
                    ("school", "Cała szkoła"),
                ],
                default="own",
                max_length=16,
            ),
        ),
        migrations.RunPython(backfill_data_scope, migrations.RunPython.noop),
    ]
