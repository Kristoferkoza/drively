from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0041_instructor_bookable_lesson_slot"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="preferred_lesson_duration_minutes",
            field=models.PositiveSmallIntegerField(
                choices=[
                    (60, "60 minut"),
                    (90, "90 minut"),
                    (120, "120 minut"),
                ],
                default=90,
            ),
        ),
    ]
