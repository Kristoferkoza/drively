from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0084_course_installments"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="hourly_rate",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
    ]
