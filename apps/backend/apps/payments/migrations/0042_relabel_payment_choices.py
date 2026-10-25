from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0041_checkout_session_settled_by_payout"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymententitlement",
            name="grant_source",
            field=models.CharField(
                choices=[
                    ("CHECKOUT", "Płatność"),
                    ("MANUAL", "Nadane ręcznie"),
                    ("PROMOTION", "Promocja"),
                    ("SUPPORT", "Obsługa klienta"),
                    ("SCHOOL", "Nadane przez szkołę"),
                ],
                default="CHECKOUT",
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("CHECKOUT_CREATED", "Rozpoczęcie płatności"),
                    ("CHECKOUT_SUCCEEDED", "Płatność opłacona"),
                    ("CHECKOUT_FAILED", "Płatność odrzucona"),
                    ("CHECKOUT_CANCELLED", "Płatność anulowana"),
                    ("CHECKOUT_EXPIRED", "Płatność wygasła"),
                    ("ORDER_CREATED", "Utworzenie zamówienia"),
                    ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                    ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                    ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                    ("SUBSCRIPTION_CANCELLED", "Anulowanie odnowienia subskrypcji"),
                    ("SUBSCRIPTION_ENDING_SOON", "Subskrypcja kończy się wkrótce"),
                    ("SUBSCRIPTION_EXPIRED", "Wygaśnięcie subskrypcji"),
                    ("PROMOTION_REDEEMED", "Wykorzystanie kodu promocyjnego"),
                    ("REFUND_CREATED", "Utworzenie zwrotu"),
                    ("REFUND_SUCCEEDED", "Zrealizowanie zwrotu"),
                    ("REFUND_FAILED", "Odrzucenie zwrotu"),
                    ("BILLING_DOCUMENT_ISSUED", "Wystawienie dokumentu sprzedaży"),
                    ("COMPLAINT_CREATED", "Utworzenie zgłoszenia płatności"),
                    ("COMPLAINT_UPDATED", "Aktualizacja zgłoszenia płatności"),
                    ("SELLER_ACCOUNT_CHANGED", "Zmiana konta rozliczeniowego"),
                    ("SELLER_ACCOUNT_APPROVED", "Zatwierdzenie konta rozliczeniowego"),
                    ("PAYOUT_CHANGED", "Zmiana wypłaty"),
                ],
                max_length=40,
            ),
        ),
    ]
