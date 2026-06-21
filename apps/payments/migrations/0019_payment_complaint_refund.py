import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0018_payment_complaint_workflow"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcomplaint",
            name="refund",
            field=models.OneToOneField(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="complaint",
                to="payments.paymentrefund",
            ),
        ),
    ]
