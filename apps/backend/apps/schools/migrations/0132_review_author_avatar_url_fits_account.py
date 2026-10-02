from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0131_alter_lessondocumentationreminder_level"),
    ]

    operations = [
        migrations.AlterField(
            model_name="schoolreview",
            name="author_avatar_url",
            field=models.URLField(blank=True, max_length=500),
        ),
    ]
