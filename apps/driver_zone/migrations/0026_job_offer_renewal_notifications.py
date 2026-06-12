from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0025_driver_zone_post_status_history"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="job_offer_expiry_notified_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=("kind", "status", "job_offer_expiry_notified_at"),
                name="dz_post_job_exp_notif_idx",
            ),
        ),
    ]
