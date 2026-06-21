from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0033_instructor_assignment_proposal"),
    ]

    operations = [
        migrations.AlterField(
            model_name="courseinstructorassignmenthistory",
            name="action",
            field=models.CharField(
                choices=[
                    ("ASSIGNED", "Przypisano instruktora"),
                    ("CHANGED", "Zmieniono instruktora"),
                    ("UNASSIGNED", "Usunięto przypisanie instruktora"),
                    ("NOTE_UPDATED", "Zaktualizowano notatkę przypisania"),
                    ("PROPOSAL_SENT", "Wysłano propozycję instruktora"),
                    ("PROPOSAL_CANCELLED", "Anulowano propozycję instruktora"),
                    ("PROPOSAL_ACCEPTED", "Zaakceptowano propozycję instruktora"),
                    ("PROPOSAL_DECLINED", "Odrzucono propozycję instruktora"),
                    ("PROPOSAL_EXPIRED", "Wygasła propozycja instruktora"),
                ],
                max_length=20,
            ),
        ),
    ]
