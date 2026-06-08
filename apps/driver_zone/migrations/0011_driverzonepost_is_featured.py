from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("driver_zone", "0010_driver_zone_educational_material_ratings"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="is_featured",
            field=models.BooleanField(default=False),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "is_featured"],
                name="dz_post_featured_idx",
            ),
        ),
    ]
