from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0113_courseenrollment_closed_instructor_name_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="courserequirementstatus",
            name="medical_certificate_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
    ]
