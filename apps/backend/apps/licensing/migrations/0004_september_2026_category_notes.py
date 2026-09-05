# Generated for Drively licensing catalogue.

from django.db import migrations

# Art. 9(1) of the Act on Vehicle Drivers, as amended by Dz.U. 2025 item 1676,
# applies from 3 September 2026. The old note hedged ("may apply") because the
# provision was still in the future; it is now in force, and D1 said nothing
# about it at all.
OLD_BUS_NOTE = (
    "Dla kierowców zawodowych kat. D/D+E od 3 września 2026 r. mogą obowiązywać "
    "odrębne progi wieku przy kwalifikacji wstępnej i przewozach na terytorium RP."
)
NEW_BUS_NOTE = (
    "Dla kierowcy zawodowego z kwalifikacją wstępną art. 9 ust. 1 ustawy o kierujących "
    "pojazdami obniża próg wieku od 3 września 2026 r.: 18 lat na liniach regularnych "
    "do 50 km na terytorium RP, 20 lat w pozostałych przewozach krajowych, 21 lat bez "
    "tych ograniczeń."
)

OLD_MIDIBUS_NOTE = (
    "Dla przewozu zawodowego osób obowiązują dodatkowe wymagania kwalifikacji wstępnej."
)
NEW_MIDIBUS_NOTE = (
    "Dla przewozu zawodowego osób obowiązują dodatkowe wymagania kwalifikacji wstępnej. "
    "Dla kierowcy z kwalifikacją wstępną art. 9 ust. 1 ustawy o kierujących pojazdami "
    "obniża próg wieku od 3 września 2026 r. do 18 lat, o ile przewóz drogowy odbywa "
    "się na terytorium RP."
)

BUS_CODES = ("D", "D+E")
MIDIBUS_CODES = ("D1", "D1+E")

# The same act that lowered category B to 17 moved these four into a separate
# art. 8(1)(3a) and left them at 18. The catalogue lowered all five together, so
# the product told a 17-year-old they could hold an A2 or a C1. Art. 8a, and with
# it the whole under-18 story, covers category B alone, which is why the note
# goes with the age.
ADULT_ONLY_CODES = {
    "A2": "Do ukończenia 18 lat kierowanie pojazdem kat. A2 jest ograniczone do terytorium RP.",
    "B+E": "Do ukończenia 18 lat kierowanie pojazdem kat. B+E jest ograniczone do terytorium RP.",
    "C1": "Do ukończenia 18 lat kierowanie pojazdem kat. C1 jest ograniczone do terytorium RP.",
    "C1+E": "Do ukończenia 18 lat kierowanie pojazdem kat. C1+E jest ograniczone do terytorium RP.",
}


def apply_notes(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    LicenseCategory.objects.filter(code__in=BUS_CODES).update(
        professional_qualification_note=NEW_BUS_NOTE
    )
    LicenseCategory.objects.filter(code__in=MIDIBUS_CODES).update(
        professional_qualification_note=NEW_MIDIBUS_NOTE
    )
    LicenseCategory.objects.filter(code__in=ADULT_ONLY_CODES).update(
        min_age_years=18,
        allows_underage_license=False,
        underage_restriction_note="",
    )


def revert_notes(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    LicenseCategory.objects.filter(code__in=BUS_CODES).update(
        professional_qualification_note=OLD_BUS_NOTE
    )
    LicenseCategory.objects.filter(code__in=MIDIBUS_CODES).update(
        professional_qualification_note=OLD_MIDIBUS_NOTE
    )
    for code, note in ADULT_ONLY_CODES.items():
        LicenseCategory.objects.filter(code=code).update(
            min_age_years=17,
            allows_underage_license=True,
            underage_restriction_note=note,
        )


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0003_correct_b_underage_restriction_note"),
    ]

    operations = [
        migrations.RunPython(apply_notes, revert_notes),
    ]
