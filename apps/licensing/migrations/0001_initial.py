# Generated for Drively licensing catalogue.

import uuid

from django.db import migrations, models

CATEGORIES = [
    {
        "code": "AM",
        "name": "AM",
        "description": "Motorowery i czterokołowce lekkie",
        "icon_key": "bike",
        "display_order": 10,
        "min_age_years": 14,
    },
    {
        "code": "A1",
        "name": "A1",
        "description": "Motocykle do 125 cm³",
        "icon_key": "bike",
        "display_order": 20,
        "min_age_years": 16,
    },
    {
        "code": "A2",
        "name": "A2",
        "description": "Motocykle do 35 kW",
        "icon_key": "bike",
        "display_order": 30,
        "min_age_years": 17,
        "allows_underage_license": True,
        "underage_restriction_note": "Do ukończenia 18 lat kierowanie pojazdem kat. A2 jest ograniczone do terytorium RP.",
    },
    {
        "code": "A",
        "name": "A",
        "description": "Motocykle bez ograniczeń",
        "icon_key": "bike",
        "display_order": 40,
        "min_age_years": 24,
        "minimum_age_note": "20 lat, jeśli kandydat ma kat. A2 od co najmniej 2 lat; inaczej 24 lata.",
        "alternative_min_age_years": 20,
        "alternative_requires_existing_license_category": "A2",
        "alternative_existing_license_min_years": 2,
        "legal_note": "Kat. A można uzyskać od 20 lat tylko przy posiadaniu kat. A2 od co najmniej 2 lat; bez tego warunku od 24 lat.",
    },
    {
        "code": "B1",
        "name": "B1",
        "description": "Czterokołowce",
        "icon_key": "car",
        "display_order": 50,
        "min_age_years": 16,
    },
    {
        "code": "B",
        "name": "B",
        "description": "Samochody osobowe",
        "icon_key": "car",
        "display_order": 60,
        "min_age_years": 17,
        "allows_underage_license": True,
        "underage_restriction_note": "Do ukończenia 18 lat kierowanie pojazdem kat. B jest ograniczone do terytorium RP.",
    },
    {
        "code": "B+E",
        "name": "B+E",
        "description": "Samochód z przyczepą",
        "icon_key": "car",
        "display_order": 70,
        "min_age_years": 17,
        "allows_underage_license": True,
        "underage_restriction_note": "Do ukończenia 18 lat kierowanie pojazdem kat. B+E jest ograniczone do terytorium RP.",
        "requires_existing_license_category": "B",
    },
    {
        "code": "C1",
        "name": "C1",
        "description": "Samochody ciężarowe do 7,5 t",
        "icon_key": "truck",
        "display_order": 80,
        "min_age_years": 17,
        "allows_underage_license": True,
        "underage_restriction_note": "Do ukończenia 18 lat kierowanie pojazdem kat. C1 jest ograniczone do terytorium RP.",
        "requires_psychological_certificate": True,
    },
    {
        "code": "C1+E",
        "name": "C1+E",
        "description": "C1 z przyczepą",
        "icon_key": "truck",
        "display_order": 90,
        "min_age_years": 17,
        "allows_underage_license": True,
        "underage_restriction_note": "Do ukończenia 18 lat kierowanie pojazdem kat. C1+E jest ograniczone do terytorium RP.",
        "requires_psychological_certificate": True,
        "requires_existing_license_category": "C1",
    },
    {
        "code": "C",
        "name": "C",
        "description": "Samochody ciężarowe powyżej 3,5 t",
        "icon_key": "truck",
        "display_order": 100,
        "min_age_years": 21,
        "requires_psychological_certificate": True,
        "is_professional": True,
        "professional_qualification_note": "Dla kierowców zawodowych możliwe są odrębne progi wieku przy kwalifikacji wstępnej.",
    },
    {
        "code": "C+E",
        "name": "C+E",
        "description": "Ciężarówka z przyczepą",
        "icon_key": "truck",
        "display_order": 110,
        "min_age_years": 21,
        "requires_psychological_certificate": True,
        "requires_existing_license_category": "C",
        "is_professional": True,
        "professional_qualification_note": "Dla kierowców zawodowych możliwe są odrębne progi wieku przy kwalifikacji wstępnej.",
    },
    {
        "code": "D1",
        "name": "D1",
        "description": "Autobusy do 17 osób łącznie z kierowcą",
        "icon_key": "bus",
        "display_order": 120,
        "min_age_years": 21,
        "requires_psychological_certificate": True,
        "is_professional": True,
        "professional_qualification_note": "Dla przewozu zawodowego osób obowiązują dodatkowe wymagania kwalifikacji wstępnej.",
    },
    {
        "code": "D1+E",
        "name": "D1+E",
        "description": "D1 z przyczepą",
        "icon_key": "bus",
        "display_order": 130,
        "min_age_years": 21,
        "requires_psychological_certificate": True,
        "requires_existing_license_category": "D1",
        "is_professional": True,
        "professional_qualification_note": "Dla przewozu zawodowego osób obowiązują dodatkowe wymagania kwalifikacji wstępnej.",
    },
    {
        "code": "D",
        "name": "D",
        "description": "Autobusy",
        "icon_key": "bus",
        "display_order": 140,
        "min_age_years": 24,
        "requires_psychological_certificate": True,
        "is_professional": True,
        "professional_qualification_note": "Dla kierowców zawodowych kat. D/D+E od 3 września 2026 r. mogą obowiązywać odrębne progi wieku przy kwalifikacji wstępnej i przewozach na terytorium RP.",
    },
    {
        "code": "D+E",
        "name": "D+E",
        "description": "Autobus z przyczepą",
        "icon_key": "bus",
        "display_order": 150,
        "min_age_years": 24,
        "requires_psychological_certificate": True,
        "requires_existing_license_category": "D",
        "is_professional": True,
        "professional_qualification_note": "Dla kierowców zawodowych kat. D/D+E od 3 września 2026 r. mogą obowiązywać odrębne progi wieku przy kwalifikacji wstępnej i przewozach na terytorium RP.",
    },
    {
        "code": "T",
        "name": "T",
        "description": "Ciągniki rolnicze i pojazdy wolnobieżne",
        "icon_key": "truck",
        "display_order": 160,
        "min_age_years": 16,
    },
    {
        "code": "TRAM",
        "name": "Tramwaj",
        "description": "Tramwaje",
        "icon_key": "tram",
        "display_order": 170,
        "min_age_years": 21,
    },
]


def seed_categories(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    for data in CATEGORIES:
        LicenseCategory.objects.update_or_create(code=data["code"], defaults=data)


def unseed_categories(apps, schema_editor):
    LicenseCategory = apps.get_model("licensing", "LicenseCategory")
    LicenseCategory.objects.filter(code__in=[category["code"] for category in CATEGORIES]).delete()


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="LicenseCategory",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True, primary_key=True, serialize=False, verbose_name="ID"
                    ),
                ),
                ("uuid", models.UUIDField(default=uuid.uuid4, editable=False, unique=True)),
                ("code", models.CharField(max_length=16, unique=True)),
                ("name", models.CharField(max_length=80)),
                ("description", models.CharField(max_length=255)),
                ("icon_key", models.CharField(default="car", max_length=32)),
                ("display_order", models.PositiveSmallIntegerField(default=0)),
                ("is_active", models.BooleanField(default=True)),
                ("min_age_years", models.PositiveSmallIntegerField()),
                ("minimum_age_note", models.CharField(blank=True, max_length=255)),
                ("course_start_offset_months", models.PositiveSmallIntegerField(default=3)),
                ("allows_underage_license", models.BooleanField(default=False)),
                ("underage_restriction_note", models.CharField(blank=True, max_length=255)),
                ("requires_guardian_consent_under_18", models.BooleanField(default=True)),
                ("requires_medical_certificate", models.BooleanField(default=True)),
                ("requires_psychological_certificate", models.BooleanField(default=False)),
                ("requires_existing_license_category", models.CharField(blank=True, max_length=16)),
                (
                    "existing_license_min_years",
                    models.PositiveSmallIntegerField(blank=True, null=True),
                ),
                (
                    "alternative_min_age_years",
                    models.PositiveSmallIntegerField(blank=True, null=True),
                ),
                (
                    "alternative_requires_existing_license_category",
                    models.CharField(blank=True, max_length=16),
                ),
                (
                    "alternative_existing_license_min_years",
                    models.PositiveSmallIntegerField(blank=True, null=True),
                ),
                ("is_professional", models.BooleanField(default=False)),
                ("professional_qualification_note", models.TextField(blank=True)),
                ("legal_note", models.TextField(blank=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={"ordering": ("display_order", "code")},
        ),
        migrations.AddIndex(
            model_name="licensecategory",
            index=models.Index(fields=["code"], name="licensing_l_code_8ac243_idx"),
        ),
        migrations.AddIndex(
            model_name="licensecategory",
            index=models.Index(
                fields=["is_active", "display_order"], name="licensing_l_is_acti_f495d3_idx"
            ),
        ),
        migrations.RunPython(seed_categories, unseed_categories),
    ]
