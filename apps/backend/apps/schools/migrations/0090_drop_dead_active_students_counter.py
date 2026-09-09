from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0089_message_templates"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="active_students_count",
        ),
    ]
