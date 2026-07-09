from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0003_driverzonepost_expires_at"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="contact_email",
            field=models.EmailField(blank=True, default="", max_length=254),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="contact_phone",
            field=models.CharField(blank=True, default="", max_length=40),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_requirements",
            field=models.TextField(blank=True, default=""),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_responsibilities",
            field=models.TextField(blank=True, default=""),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_salary",
            field=models.CharField(blank=True, default="", max_length=120),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_work_mode",
            field=models.CharField(
                blank=True,
                choices=[
                    ("LOCAL", "Lokalna"),
                    ("NATIONAL", "Krajowa"),
                    ("INTERNATIONAL", "Międzynarodowa"),
                    ("MIXED", "Mieszana"),
                ],
                default="",
                max_length=32,
            ),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name="driverzonepost",
            name="job_work_system",
            field=models.CharField(blank=True, default="", max_length=120),
            preserve_default=False,
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "job_work_mode"],
                name="dz_post_work_mode_idx",
            ),
        ),
    ]
