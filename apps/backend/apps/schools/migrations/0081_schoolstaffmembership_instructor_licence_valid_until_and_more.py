from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0080_theorysession_theoryattendance_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="instructor_licence_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="medical_exam_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolstaffmembership",
            name="psychological_exam_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
    ]
