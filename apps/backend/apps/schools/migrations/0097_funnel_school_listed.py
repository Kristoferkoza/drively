from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0096_student_lead_course_offer"),
    ]

    operations = [
        migrations.AlterField(
            model_name="funnelevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("SEARCH_RESULTS", "Wyniki wyszukiwania"),
                    ("SEARCH_NO_RESULTS", "Wyszukiwanie bez wyników"),
                    ("SCHOOL_LISTED", "Szkoła pokazana w wynikach"),
                    ("SCHOOL_OPENED", "Otwarcie profilu szkoły"),
                    ("OFFER_OPENED", "Otwarcie oferty"),
                    ("LEAD_SUBMITTED", "Wysłanie zapytania do szkoły"),
                    ("CHECKOUT_STARTED", "Rozpoczęcie zapisu"),
                    ("ACCOUNT_CREATED", "Utworzenie konta"),
                    ("PAYMENT_STARTED", "Rozpoczęcie płatności"),
                    ("PAYMENT_SUCCEEDED", "Płatność zakończona"),
                    ("PAYMENT_ABANDONED", "Płatność porzucona"),
                ],
                max_length=32,
            ),
        ),
    ]
