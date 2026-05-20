from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0003_user_uuid_and_avatar_url"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="last_password_change_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
