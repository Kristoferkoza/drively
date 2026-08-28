from django.db import migrations

# Keys folded into the one that already gated the same thing, with the value
# OR-ed in so nobody loses access. Both merges remove a checkbox that could not
# change anything: outside the demo seed nothing checked canManageCourseCatalog
# separately from canManagePricing, and the three documentation actions were all
# opened by canManageLessons as well, so unticking them was a no-op for anyone
# who managed lessons.
_MERGES = {
    "canManagePricing": ("canManageCourseCatalog",),
    "canEditLessonDocumentation": (
        "canCorrectLessonDocumentation",
        "canExportLessonDocumentation",
        "canViewLessonDocumentationAuditLog",
    ),
}


def merge_permission_keys(apps, schema_editor):
    Membership = apps.get_model("schools", "SchoolStaffMembership")
    db_alias = schema_editor.connection.alias

    for membership in Membership.objects.using(db_alias).iterator():
        perms = membership.permissions or {}
        changed = False

        for target, absorbed in _MERGES.items():
            granted = any(perms.get(key) for key in absorbed)
            if granted and not perms.get(target):
                perms[target] = True
                changed = True
            for key in absorbed:
                if key in perms:
                    del perms[key]
                    changed = True

        if changed:
            membership.permissions = perms
            membership.save(update_fields=["permissions"])


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0119_schoolstaffmembership_data_scope"),
    ]

    operations = [
        migrations.RunPython(merge_permission_keys, migrations.RunPython.noop),
    ]
