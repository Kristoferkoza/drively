from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0023_driver_zone_premium_material_access"),
    ]

    operations = [
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=("status", "kind", "author_verification_status"),
                name="dz_post_author_status_idx",
            ),
        ),
    ]
