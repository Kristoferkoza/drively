from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0059_record_book_retention"),
    ]

    operations = [
        migrations.AlterField(
            model_name="lessondocumentationauditlog",
            name="action",
            field=models.CharField(
                choices=[
                    ("VIEWED", "Wyświetlono dokumentację"),
                    ("OFFICIAL_ENTRY_UPDATED", "Zaktualizowano wpis oficjalny"),
                    ("TEACHING_NOTE_UPDATED", "Zaktualizowano notatkę instruktorską"),
                    ("AMENDMENT_REQUESTED", "Zgłoszono korektę wpisu"),
                    ("AMENDMENT_APPROVED", "Zatwierdzono korektę wpisu"),
                    ("AMENDMENT_REJECTED", "Odrzucono korektę wpisu"),
                    ("OFFICIAL_ENTRY_EXPORTED", "Wyeksportowano wpis oficjalny"),
                    ("INSTRUCTOR_SIGNED", "Podpis instruktora"),
                    ("STUDENT_SIGNATURE_CONFIRMED", "Potwierdzono podpis kursanta"),
                    ("LOCKED", "Zablokowano wpis oficjalny"),
                    ("OFFICIAL_ENTRY_DESTROYED", "Zniszczono kartę zajęć po okresie retencji"),
                ],
                max_length=48,
            ),
        ),
    ]
