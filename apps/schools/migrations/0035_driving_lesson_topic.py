from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0034_expired_instructor_proposal_history_action"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="topic",
            field=models.CharField(
                choices=[
                    ("GENERAL", "Praktyka ogólna"),
                    ("MANEUVERS", "Plac manewrowy"),
                    ("PARKING", "Parkowanie"),
                    ("CITY_TRAFFIC", "Ruch miejski"),
                    ("EXAM_ROUTES", "Trasy egzaminacyjne"),
                    ("NIGHT_DRIVING", "Jazda nocna"),
                    ("INTERNAL_EXAM", "Egzamin wewnętrzny"),
                    ("ADDITIONAL_PRACTICE", "Jazda doszkalająca"),
                    ("OTHER", "Inny"),
                ],
                default="GENERAL",
                max_length=32,
            ),
        ),
    ]
