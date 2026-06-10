from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0013_provider_fee_policies"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("CHECKOUT_CREATED", "Utworzenie checkoutu"),
                    ("CHECKOUT_SUCCEEDED", "Checkout opłacony"),
                    ("CHECKOUT_FAILED", "Checkout odrzucony"),
                    ("CHECKOUT_CANCELLED", "Checkout anulowany"),
                    ("CHECKOUT_EXPIRED", "Checkout wygasł"),
                    ("ORDER_CREATED", "Utworzenie zamówienia"),
                    ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                    ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                    ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                    (
                        "SUBSCRIPTION_CANCELLED",
                        "Anulowanie odnowienia subskrypcji",
                    ),
                    ("SUBSCRIPTION_EXPIRED", "Wygaśnięcie subskrypcji"),
                    ("REFUND_CREATED", "Utworzenie zwrotu"),
                    ("REFUND_SUCCEEDED", "Zrealizowanie zwrotu"),
                ],
                max_length=40,
            ),
        ),
    ]
