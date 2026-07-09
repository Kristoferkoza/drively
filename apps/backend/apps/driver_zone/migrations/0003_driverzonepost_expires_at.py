from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0002_driver_zone_filters"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="expires_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "expires_at"],
                name="dz_post_expiry_idx",
            ),
        ),
    ]
