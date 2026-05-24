# Generated manually for school fleet management.

from django.db import migrations, models


def set_vehicle_status_from_is_active(apps, schema_editor):
    SchoolVehicle = apps.get_model("schools", "SchoolVehicle")
    SchoolVehicle.objects.filter(is_active=False).update(status="SERVICE")


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0010_instructor_availability"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolvehicle",
            name="registration_number",
            field=models.CharField(blank=True, max_length=32),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="transmission",
            field=models.CharField(
                choices=[("MANUAL", "Manualna"), ("AUTOMATIC", "Automatyczna")],
                default="MANUAL",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="status",
            field=models.CharField(
                choices=[
                    ("ACTIVE", "Aktywny"),
                    ("SERVICE", "Serwis"),
                    ("RETIRED", "Wycofany"),
                ],
                default="ACTIVE",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="inspection_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="insurance_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolvehicle",
            name="service_notes",
            field=models.TextField(blank=True),
        ),
        migrations.RunPython(set_vehicle_status_from_is_active, noop_reverse),
        migrations.AddIndex(
            model_name="schoolvehicle",
            index=models.Index(
                fields=["school", "status"],
                name="school_vehicle_status_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="schoolvehicle",
            index=models.Index(
                fields=["school", "is_active"],
                name="school_vehicle_active_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="schoolvehicle",
            constraint=models.UniqueConstraint(
                condition=~models.Q(registration_number=""),
                fields=("school", "registration_number"),
                name="uniq_school_vehicle_registration",
            ),
        ),
    ]
