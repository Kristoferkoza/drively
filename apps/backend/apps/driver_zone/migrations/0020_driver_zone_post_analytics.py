from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0019_driver_zone_legal_alert_metadata"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="cta_click_count",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="view_count",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "view_count"],
                name="dz_post_view_count_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "cta_click_count"],
                name="dz_post_cta_click_idx",
            ),
        ),
    ]
