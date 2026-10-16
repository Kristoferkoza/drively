from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0138_courseenrollment_closed_pkk"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolvehicle",
            name="updated_at",
            field=models.DateTimeField(auto_now=True),
        ),
    ]
