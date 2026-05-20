from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0004_alter_user_groups"),
        ("users", "0004_user_last_password_change_at"),
    ]

    operations = []
