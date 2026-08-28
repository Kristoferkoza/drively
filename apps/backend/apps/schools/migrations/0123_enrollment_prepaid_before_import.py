from django.db import migrations, models


class Migration(migrations.Migration):
    """What a learner had already paid before their school moved in.

    Additive and defaulted to zero, so every existing enrollment reads as "paid
    nothing before us", which is true: they started here.
    """

    dependencies = [
        ("schools", "0122_remove_schoolstaffmembership_all_branches"),
    ]

    operations = [
        migrations.AddField(
            model_name="courseenrollment",
            name="prepaid_before_import",
            field=models.PositiveIntegerField(default=0),
        ),
    ]
