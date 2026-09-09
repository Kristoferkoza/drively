from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0077_coursepayment_refunded_amount_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolvehicle",
            name="autocasco_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
    ]
