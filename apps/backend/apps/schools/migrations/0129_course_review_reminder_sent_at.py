from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0128_remove_document_requirement_flags"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="review_reminder_sent_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
