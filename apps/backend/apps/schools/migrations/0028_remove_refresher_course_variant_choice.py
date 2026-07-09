from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0027_remove_legacy_course_extras"),
    ]

    operations = [
        migrations.AlterField(
            model_name="schoolcoursevariant",
            name="variant_type",
            field=models.CharField(
                choices=[
                    ("STANDARD", "Standardowy"),
                    ("E_LEARNING", "E-learning"),
                    ("WEEKEND", "Weekendowy"),
                    ("MORNING", "Poranny"),
                    ("AFTERNOON", "Popołudniowy"),
                    ("EVENING", "Wieczorowy"),
                    ("EXPRESS", "Ekspresowy"),
                    ("INDIVIDUAL", "Indywidualny"),
                    ("EXTENDED", "Rozszerzony"),
                    ("AUTOMATIC", "Automat"),
                    ("LANGUAGE", "Językowy"),
                    ("PRACTICE_ONLY", "Tylko praktyka"),
                ],
                default="STANDARD",
                max_length=32,
            ),
        ),
    ]
