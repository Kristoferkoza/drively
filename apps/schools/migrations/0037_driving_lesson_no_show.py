import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("schools", "0036_driving_lesson_completion_note"),
    ]

    operations = [
        migrations.AlterField(
            model_name="drivinglesson",
            name="status",
            field=models.CharField(
                choices=[
                    ("SCHEDULED", "Zaplanowana"),
                    ("COMPLETED", "Zakończona"),
                    ("CANCELLED", "Odwołana"),
                    ("NO_SHOW", "Nieobecność"),
                ],
                default="SCHEDULED",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="no_show_note",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="no_show_marked_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="no_show_driving_lessons",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="drivinglesson",
            name="no_show_marked_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
