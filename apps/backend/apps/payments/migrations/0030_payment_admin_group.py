from django.conf import settings
from django.db import migrations

PERMISSION_CODENAME = "manage_payment_admin"
GROUP_NAME = "Finanse"


def grant_payment_admin(apps, schema_editor):
    Permission = apps.get_model("auth", "Permission")
    Group = apps.get_model("auth", "Group")
    ContentType = apps.get_model("contenttypes", "ContentType")
    User = apps.get_model(*settings.AUTH_USER_MODEL.split("."))

    # Create the permission explicitly rather than waiting for the post_migrate
    # signal: this data migration runs before that signal fires, so the row is
    # not there yet. get_or_create keeps the later signal from duplicating it.
    content_type, _ = ContentType.objects.get_or_create(
        app_label="payments", model="paymentproduct"
    )
    permission, _ = Permission.objects.get_or_create(
        codename=PERMISSION_CODENAME,
        content_type=content_type,
        defaults={"name": "Can manage payment administration"},
    )

    group, _ = Group.objects.get_or_create(name=GROUP_NAME)
    group.permissions.add(permission)

    # Auto-grant so the change never locks out a current administrator: every
    # existing is_staff user joins the Finanse group and keeps payment access.
    for user in User.objects.filter(is_staff=True):
        user.groups.add(group)


def revoke_payment_admin(apps, schema_editor):
    Group = apps.get_model("auth", "Group")
    Group.objects.filter(name=GROUP_NAME).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0029_payment_admin_permission"),
    ]

    operations = [
        migrations.RunPython(grant_payment_admin, revoke_payment_admin),
    ]
