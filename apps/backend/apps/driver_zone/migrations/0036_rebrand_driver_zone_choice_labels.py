# Carry the Drively choice labels into migration state.
# Labels only, so no row is touched and no DDL is emitted, but Django keeps
# choices in migration state and without this makemigrations reports drift.
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0035_reconcile_post_indexes_and_choice_labels"),
    ]

    operations = [
        migrations.AlterField(
            model_name="driverzonepost",
            name="author_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("VERIFIED_INSTRUCTOR", "Zweryfikowany instruktor"),
                    ("VERIFIED_SCHOOL", "Zweryfikowana szkoła"),
                    ("DRIVELY_PARTNER", "Partner Drively"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="driverzonepost",
            name="employer_verification_status",
            field=models.CharField(
                blank=True,
                choices=[
                    ("UNVERIFIED", "Niezweryfikowana"),
                    ("VERIFIED_COMPANY", "Zweryfikowana firma"),
                    ("DRIVELY_PARTNER", "Partner Drively"),
                ],
                max_length=40,
            ),
        ),
    ]
