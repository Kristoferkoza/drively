from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("theory", "0008_questionoptiontranslation_questiontranslation"),
    ]

    operations = [
        migrations.AddField(
            model_name="examsession",
            name="language",
            field=models.CharField(default="pl", max_length=5),
        ),
    ]
