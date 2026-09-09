from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0116_alter_courseenrollment_first_aid_required"),
    ]

    operations = [
        migrations.AddField(
            model_name="lessonentryamendment",
            name="practice_done_synced_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
