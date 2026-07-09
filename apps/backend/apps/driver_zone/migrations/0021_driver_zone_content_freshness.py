from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0020_driver_zone_post_analytics"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="content_freshness_status",
            field=models.CharField(
                choices=[
                    ("CURRENT", "Aktualne"),
                    ("NEEDS_REVIEW", "Wymaga weryfikacji"),
                    ("OUTDATED", "Nieaktualne"),
                    ("ARCHIVAL", "Archiwalne"),
                ],
                default="CURRENT",
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="content_freshness_note",
            field=models.CharField(blank=True, max_length=300),
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="content_last_reviewed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "content_freshness_status"],
                name="dz_post_fresh_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "content_last_reviewed_at"],
                name="dz_post_content_review_idx",
            ),
        ),
    ]
