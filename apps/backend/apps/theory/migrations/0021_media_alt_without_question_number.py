from django.db import migrations
from django.db.models import F, Value
from django.db.models.functions import Concat

ALT = "Materiał do pytania"


def numbered_alt():
    # The exact text the importer wrote, so an alt edited by hand in the admin stays.
    return Concat(Value(f"{ALT} "), F("external_id"))


def drop_question_number(apps, schema_editor):
    Question = apps.get_model("theory", "Question")
    Question.objects.filter(media_alt=numbered_alt()).update(media_alt=ALT)


def restore_question_number(apps, schema_editor):
    Question = apps.get_model("theory", "Question")
    Question.objects.filter(media_alt=ALT).update(media_alt=numbered_alt())


class Migration(migrations.Migration):
    dependencies = [
        ("theory", "0020_one_free_exam_per_user_per_day"),
    ]

    operations = [
        migrations.RunPython(drop_question_number, restore_question_number),
    ]
