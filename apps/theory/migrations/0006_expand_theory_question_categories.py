from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0004_license_categories"),
    ]

    operations = [
        migrations.AlterField(
            model_name="question",
            name="category",
            field=models.CharField(
                choices=[
                    ("road-signs-and-signals", "Znaki i sygnały drogowe"),
                    ("right-of-way", "Pierwszeństwo przejazdu"),
                    ("speed-and-distance", "Prędkość i odstęp"),
                    ("traffic-manoeuvres", "Manewry w ruchu drogowym"),
                    ("driver-obligations", "Obowiązki kierowcy"),
                    ("road-rules", "Pozostałe przepisy ruchu drogowego"),
                    ("driving-technique", "Technika kierowania pojazdem"),
                    ("vehicle-maintenance", "Budowa pojazdu i obsługa techniczna"),
                    ("accident-and-first-aid", "Wypadek i pierwsza pomoc"),
                ],
                default="road-rules",
                max_length=40,
            ),
        ),
    ]
