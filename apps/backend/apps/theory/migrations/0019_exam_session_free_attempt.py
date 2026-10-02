from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0018_examsession_accelerated"),
    ]

    operations = [
        migrations.AddField(
            model_name="examsession",
            name="free_attempt",
            field=models.BooleanField(default=True),
        ),
    ]
