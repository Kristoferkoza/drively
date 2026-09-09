from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0034_remove_driver_zone_material"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymententitlement",
            name="grant_source",
            field=models.CharField(
                choices=[
                    ("CHECKOUT", "Checkout"),
                    ("MANUAL", "Ręczny grant"),
                    ("PROMOTION", "Promocja"),
                    ("SUPPORT", "Obsługa klienta"),
                    ("SCHOOL", "Nadane przez szkołę"),
                ],
                default="CHECKOUT",
                max_length=20,
            ),
        ),
    ]
