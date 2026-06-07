from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0004_driver_zone_job_offer_fields"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="job_offer_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("DRIVER_CATEGORY_B", "Kierowca kat. B"),
                    ("DELIVERY_DRIVER", "Dostawca"),
                    ("COURIER", "Kurier"),
                    ("VAN_DRIVER", "Kierowca busa"),
                    ("DRIVER_CATEGORY_C", "Kierowca kat. C"),
                    ("DRIVER_CATEGORY_CE", "Kierowca C+E"),
                    ("BUS_DRIVER", "Kierowca autobusu"),
                    ("INTERNATIONAL_TRANSPORT", "Transport międzynarodowy"),
                    ("LOCAL_TRANSPORT", "Transport lokalny"),
                    ("SEASONAL_WORK", "Praca sezonowa"),
                    ("INTERNSHIP", "Staż/praktyka"),
                ],
                max_length=40,
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_offer_type"],
                name="dz_post_job_type_idx",
            ),
        ),
    ]
