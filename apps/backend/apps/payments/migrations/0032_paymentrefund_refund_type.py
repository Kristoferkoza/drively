from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0031_paymentbillingdocument_seller_name"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentrefund",
            name="refund_type",
            field=models.CharField(
                choices=[
                    ("WITHDRAWAL", "Odstąpienie konsumenckie (14 dni)"),
                    ("SCHOOL_CANCELLATION", "Anulowanie przez szkołę"),
                    ("LATE_CANCELLATION", "Rezygnacja po terminie odstąpienia"),
                ],
                default="WITHDRAWAL",
                max_length=32,
            ),
        ),
    ]
