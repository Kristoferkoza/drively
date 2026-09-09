from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0099_drop_denormalized_school_rating"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="student_birth_date",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="courseenrollment",
            name="student_name",
            field=models.CharField(blank=True, max_length=255),
        ),
    ]
