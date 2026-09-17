from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0127_merge_instructor_override_and_document_removal"),
    ]

    operations = [
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="guardian_consent_completed",
        ),
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="medical_certificate_completed",
        ),
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="pkk_completed",
        ),
        migrations.RemoveField(
            model_name="courserequirementstatus",
            name="psychological_certificate_completed",
        ),
    ]
