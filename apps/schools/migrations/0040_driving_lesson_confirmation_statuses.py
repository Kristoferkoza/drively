from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0039_decimal_practice_hours"),
    ]

    operations = [
        migrations.AlterField(
            model_name="drivinglesson",
            name="status",
            field=models.CharField(
                choices=[
                    ("PROPOSED", "Oczekuje na potwierdzenie"),
                    ("SCHEDULED", "Zaplanowana"),
                    ("COMPLETED", "Zakończona"),
                    ("CANCELLED", "Odwołana"),
                    ("EXPIRED", "Wygasła"),
                    ("NO_SHOW", "Nieobecność"),
                ],
                default="SCHEDULED",
                max_length=20,
            ),
        ),
    ]
