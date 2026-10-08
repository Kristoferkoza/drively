from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0134_course_practice_hours_addition"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembershipaudit",
            name="from_teaching",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembershipaudit",
            name="to_teaching",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="schoolstaffmembershipaudit",
            name="action",
            field=models.CharField(
                choices=[
                    ("STATE_CHANGED", "Zmiana stanu członkostwa"),
                    ("PERMISSIONS_CHANGED", "Zmiana uprawnień członkostwa"),
                    ("TEACHING_CHANGED", "Zmiana kategorii i numeru ewidencyjnego"),
                ],
                default="STATE_CHANGED",
                max_length=20,
            ),
        ),
    ]
