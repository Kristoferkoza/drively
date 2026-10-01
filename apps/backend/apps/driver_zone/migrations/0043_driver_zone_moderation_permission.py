from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0042_september_2026_legal_update_drafts"),
    ]

    operations = [
        migrations.AlterModelOptions(
            name="driverzonepost",
            options={
                "ordering": ("-published_at", "-created_at"),
                "permissions": [
                    ("manage_driver_zone_moderation", "Can manage Driver Zone moderation")
                ],
            },
        ),
    ]
