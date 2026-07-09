from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0026_service_order_checkout_fk"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="courseenrollment",
            name="selected_extras",
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="selected_service_addons",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.DeleteModel(
            name="SchoolCourseExtra",
        ),
    ]
