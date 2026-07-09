from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0021_course_extra_quantities"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="schoolcourseextra",
            name="quantity_step",
        ),
    ]
