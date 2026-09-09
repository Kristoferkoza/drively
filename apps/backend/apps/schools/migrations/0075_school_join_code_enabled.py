from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0074_row_level_security"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivingschool",
            name="join_code_enabled",
            field=models.BooleanField(default=True),
        ),
    ]
