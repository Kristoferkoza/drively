from django.db import migrations, models

# A blank number becomes one the office has to replace, unique because it carries
# the row's own id; the reverse clears exactly these values and nothing a school typed.
PLACEHOLDER = "BRAK-{pk}"


def fill_blank_registrations(apps, schema_editor):
    Vehicle = apps.get_model("schools", "SchoolVehicle")
    db_alias = schema_editor.connection.alias

    for pk in (
        Vehicle.objects.using(db_alias).filter(registration_number="").values_list("pk", flat=True)
    ):
        Vehicle.objects.using(db_alias).filter(pk=pk).update(
            registration_number=PLACEHOLDER.format(pk=pk)
        )


def clear_placeholder_registrations(apps, schema_editor):
    Vehicle = apps.get_model("schools", "SchoolVehicle")
    db_alias = schema_editor.connection.alias

    rows = Vehicle.objects.using(db_alias).filter(registration_number__startswith="BRAK-")
    for pk, number in rows.values_list("pk", "registration_number"):
        if number == PLACEHOLDER.format(pk=pk):
            Vehicle.objects.using(db_alias).filter(pk=pk).update(registration_number="")


class Migration(migrations.Migration):

    dependencies = [
        ("licensing", "0005_tram_permit_code_pt"),
        ("schools", "0129_course_review_reminder_sent_at"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="schoolvehicle",
            name="uniq_school_vehicle_registration",
        ),
        migrations.RunPython(fill_blank_registrations, clear_placeholder_registrations),
        migrations.AlterField(
            model_name="schoolvehicle",
            name="registration_number",
            field=models.CharField(max_length=32),
        ),
        migrations.AddConstraint(
            model_name="schoolvehicle",
            constraint=models.UniqueConstraint(
                fields=("school", "registration_number"), name="uniq_school_vehicle_registration"
            ),
        ),
    ]
