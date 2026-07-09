from django.db import migrations, models


def move_legacy_elearning_variants_to_standard(apps, schema_editor):
    SchoolCourseVariant = apps.get_model("schools", "SchoolCourseVariant")
    SchoolCourseVariant.objects.filter(variant_type="E_LEARNING").update(
        variant_type="STANDARD",
    )


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0029_course_theory_options"),
    ]

    operations = [
        migrations.RunPython(
            move_legacy_elearning_variants_to_standard,
            migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="schoolcoursevariant",
            name="variant_type",
            field=models.CharField(
                choices=[
                    ("STANDARD", "Standardowy"),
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
