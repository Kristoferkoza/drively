import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0029_emailproviderevent_emailsuppression"),
    ]

    operations = [
        migrations.AlterField(
            model_name="user",
            name="phone",
            field=models.CharField(
                blank=True,
                max_length=32,
                validators=[
                    django.core.validators.RegexValidator(
                        message="Podaj poprawny numer telefonu.", regex="^\\+?[0-9\\s-]{7,}$"
                    )
                ],
            ),
        ),
    ]
