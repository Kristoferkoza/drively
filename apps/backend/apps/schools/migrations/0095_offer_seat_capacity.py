from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0094_student_leads"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolcourseoffer",
            name="seat_capacity",
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
    ]
