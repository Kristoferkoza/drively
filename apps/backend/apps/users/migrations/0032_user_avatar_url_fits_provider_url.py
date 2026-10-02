from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0031_user_email_case_insensitive_unique"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="avatar_url",
            field=models.URLField(blank=True, max_length=500),
        ),
    ]
