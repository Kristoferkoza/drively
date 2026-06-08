from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0011_school_vehicle_fleet_fields"),
    ]

    operations = [
        migrations.AddField(
            model_name="courserequirementstatus",
            name="psychological_certificate_completed",
            field=models.BooleanField(default=False),
        ),
        migrations.AlterField(
            model_name="coursedocument",
            name="type",
            field=models.CharField(
                choices=[
                    ("PKK", "Profil Kandydata na Kierowcę"),
                    ("MEDICAL_CERTIFICATE", "Orzeczenie lekarskie"),
                    ("GUARDIAN_CONSENT", "Zgoda rodzica lub opiekuna"),
                    ("PSYCHOLOGICAL_CERTIFICATE", "Orzeczenie psychologiczne"),
                    ("OTHER", "Inny dokument"),
                ],
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="coursedocument",
            name="status",
            field=models.CharField(
                choices=[
                    ("MISSING", "Brak"),
                    ("RECEIVED", "Otrzymany"),
                    ("NEEDS_CORRECTION", "Do poprawy"),
                    ("ACCEPTED", "Zaakceptowany"),
                    ("PENDING", "Do weryfikacji"),
                    ("REJECTED", "Odrzucony"),
                ],
                default="MISSING",
                max_length=20,
            ),
        ),
    ]
