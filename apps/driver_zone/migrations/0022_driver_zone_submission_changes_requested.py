from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0021_driver_zone_content_freshness"),
    ]

    operations = [
        migrations.AlterField(
            model_name="driverzonepost",
            name="status",
            field=models.CharField(
                choices=[
                    ("PENDING", "Do weryfikacji"),
                    ("CHANGES_REQUESTED", "Wymaga poprawek"),
                    ("PUBLISHED", "Opublikowany"),
                    ("REJECTED", "Odrzucony"),
                    ("ARCHIVED", "Zarchiwizowany"),
                ],
                default="PENDING",
                max_length=20,
            ),
        ),
    ]
