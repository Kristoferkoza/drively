from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0017_examsession_client_session_id_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="examsession",
            name="accelerated",
            field=models.BooleanField(default=False),
        ),
    ]
