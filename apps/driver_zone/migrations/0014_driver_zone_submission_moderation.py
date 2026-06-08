from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0013_driver_zone_content_report_resolution"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="rejection_reason",
            field=models.CharField(
                blank=True,
                choices=[
                    ("SPAM", "Spam"),
                    ("LOW_QUALITY", "Niska jakość"),
                    ("WRONG_CATEGORY", "Błędna kategoria"),
                    ("UNCLEAR_OFFER", "Niejasna oferta"),
                    ("RULES_VIOLATION", "Naruszenie regulaminu"),
                    ("MISSING_AUTHOR_DATA", "Brak danych autora"),
                    ("OTHER", "Inny powód"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "created_at"],
                name="dz_post_pending_idx",
            ),
        ),
    ]
