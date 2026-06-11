# Generated for Drively payment subscription ending notifications.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0019_payment_complaint_refund"),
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
                    ("SUBSCRIPTION_CANCELLED", "Anulowanie odnowienia subskrypcji"),
                    ("SUBSCRIPTION_ENDING_SOON", "Subskrypcja kończy się wkrótce"),
                    ("SUBSCRIPTION_EXPIRED", "Wygaśnięcie subskrypcji"),
                    ("PROMOTION_REDEEMED", "Realizacja promocji"),
                    ("REFUND_CREATED", "Utworzenie zwrotu"),
                    ("REFUND_SUCCEEDED", "Zrealizowanie zwrotu"),
                    ("COMPLAINT_CREATED", "Utworzenie zgłoszenia płatniczego"),
                    ("COMPLAINT_UPDATED", "Aktualizacja zgłoszenia płatniczego"),
                ],
                max_length=40,
            ),
        ),
    ]
