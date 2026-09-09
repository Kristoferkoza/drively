from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0115_contentreport"),
    ]

    operations = [
        migrations.AlterField(
            model_name="courseenrollment",
            name="first_aid_required",
            field=models.PositiveSmallIntegerField(default=0),
        ),
    ]
