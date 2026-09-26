from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0130_vehicle_registration_required"),
    ]

    operations = [
        migrations.AlterField(
            model_name="lessondocumentationreminder",
            name="level",
            field=models.CharField(
                choices=[
                    ("INSTRUCTOR_NUDGE", "Przypomnienie po lekcji"),
                    ("INSTRUCTOR_OVERDUE", "Przypomnienie po terminie"),
                    ("MANAGER_ESCALATION", "Eskalacja do kierownika"),
                    ("STUDENT_SIGNATURE", "Przypomnienie kursanta o podpisie"),
                ],
                max_length=32,
            ),
        ),
    ]
