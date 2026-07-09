import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0035_driving_lesson_topic"),
    ]

    operations = [
        migrations.AddField(
            model_name="drivinglesson",
            name="completion_note",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="completed_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="completed_driving_lessons",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
