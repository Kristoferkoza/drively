from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0067_alter_courseenrollment_preferred_instructor_and_more"),
    ]

    operations = [
        migrations.DeleteModel(
            name="SchoolInstructor",
        ),
    ]
