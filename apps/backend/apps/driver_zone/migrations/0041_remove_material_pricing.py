from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0040_learner_declaration"),
    ]

    operations = [
        migrations.RemoveIndex(
            model_name="driverzonepost",
            name="dz_post_price_type_idx",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="price_type",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="price_amount",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="price_currency",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="is_drively_intermediated",
        ),
        migrations.RemoveField(
            model_name="driverzonepost",
            name="is_premium_included",
        ),
    ]
