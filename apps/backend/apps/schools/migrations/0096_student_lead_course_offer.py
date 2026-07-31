import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0095_offer_seat_capacity"),
    ]

    operations = [
        migrations.AddField(
            model_name="studentlead",
            name="course_offer",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="waiting_leads",
                to="schools.schoolcourseoffer",
            ),
        ),
    ]
