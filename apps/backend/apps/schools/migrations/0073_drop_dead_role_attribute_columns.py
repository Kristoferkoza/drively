from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0072_school_lead"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="is_instructor",
        ),
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="is_manager",
        ),
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="is_office",
        ),
        migrations.RemoveField(
            model_name="schoolstaffmembership",
            name="is_owner",
        ),
    ]
