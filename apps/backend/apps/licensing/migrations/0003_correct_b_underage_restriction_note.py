# Generated for Drively licensing catalogue.

from django.db import migrations

OLD_NOTE = "Do ukończenia 18 lat kierowanie pojazdem kat. B jest ograniczone do terytorium RP."
NEW_NOTE = (
    "Do 18. urodzin kierowanie kat. B ograniczone do terytorium RP; przez pierwsze "
    "6 miesięcy wymagany pasażer-opiekun z przodu (art. 8a). Zakaz przewozu osób "
    "poniżej 18 lat bez opiekuna i transportu zarobkowego (art. 91 ust. 5)."
)


def correct_note(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    LicenseCategory.objects.filter(code="B").update(underage_restriction_note=NEW_NOTE)


def revert_note(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    LicenseCategory.objects.filter(code="B").update(underage_restriction_note=OLD_NOTE)


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0002_stabilize_index_names"),
    ]

    operations = [
        migrations.RunPython(correct_note, revert_note),
    ]
