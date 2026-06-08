from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0018_driver_zone_job_trust_metadata"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="is_legal_alert",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="legal_alert_title",
            field=models.CharField(blank=True, max_length=150),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="legal_alert_summary",
            field=models.CharField(blank=True, max_length=300),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="legal_alert_expires_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "is_legal_alert"],
                name="dz_post_legal_alert_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "legal_alert_expires_at"],
                name="dz_post_alert_exp_idx",
            ),
        ),
    ]
