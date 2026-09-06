# QA-25: one code for the tram permit in both category tables.
#
# `licensing.LicenseCategory` called it TRAM and `theory.LicenseCategory` PT,
# so the first query joining theory to a course by category code would have
# lost the tram in silence. The owner's ruling of 2026-09-05: one code, taken
# from the external source. The source is the ministry question catalog the
# theory module imports (`.local-import/katalog.xlsx`): its `Kategorie`
# column marks 439 of 3535 questions with PT and never writes TRAM, and the
# importer validates the column against the theory codes, so PT is the code
# the outside world fixes and licensing follows it.
#
# The code is also stored as text outside the category table, wherever a row
# remembers the category it was created for, so those columns move with it.

from django.db import migrations

OLD_CODE = "TRAM"
NEW_CODE = "PT"

# Columns whose values come from the licensing table, so they move both ways.
CODE_COLUMNS = (
    ("licensing", "LicenseCategory", "code"),
    ("schools", "CourseEnrollment", "category"),
    ("schools", "CandidateProfile", "category"),
    ("schools", "FunnelEvent", "category"),
)

# Free text a reader typed, never validated against the licensing table. It
# follows the rename forwards, so a subscriber who wrote the old code keeps
# matching, and stays as it is on the way back: PT was the theory code before
# this migration, so a reader may have typed it on purpose.
DRIVER_ZONE_COLUMNS = (
    ("driver_zone", "DriverZonePost", "license_category"),
    ("driver_zone", "DriverZoneExamMistake", "license_category"),
    ("driver_zone", "DriverZoneLegalUpdateSubscription", "license_category"),
)


def rename_code(apps, old, new, *, columns=CODE_COLUMNS):
    for app_label, model_name, column in columns:
        model = apps.get_model(app_label, model_name)
        model.objects.filter(**{column: old}).update(**{column: new})

    # An instructor's categories are a JSON list of codes. `icontains` reads
    # the field as text on both engines (the JSON `contains` lookup is
    # PostgreSQL-only, and the fast test lane is SQLite); the exact match
    # happens in Python.
    SchoolStaffMembership = apps.get_model("schools", "SchoolStaffMembership")
    changed = []
    for membership in SchoolStaffMembership.objects.filter(categories__icontains=old).only(
        "id", "categories"
    ):
        if old in membership.categories:
            membership.categories = [new if code == old else code for code in membership.categories]
            changed.append(membership)
    SchoolStaffMembership.objects.bulk_update(changed, ["categories"])


def forwards(apps, schema_editor):
    rename_code(apps, OLD_CODE, NEW_CODE, columns=CODE_COLUMNS + DRIVER_ZONE_COLUMNS)


def backwards(apps, schema_editor):
    rename_code(apps, NEW_CODE, OLD_CODE)


class Migration(migrations.Migration):
    dependencies = [
        ("licensing", "0004_september_2026_category_notes"),
        ("schools", "0124_enrollment_created_by"),
        ("driver_zone", "0042_september_2026_legal_update_drafts"),
    ]

    operations = [migrations.RunPython(forwards, backwards)]
