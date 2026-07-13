import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ("contenttypes", "0002_remove_content_type_name"),
    ]

    operations = [
        migrations.CreateModel(
            name="DemoSeedRecord",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("scenario_key", models.CharField(db_index=True, max_length=255)),
                ("run_id", models.CharField(blank=True, default="", max_length=64)),
                ("object_id", models.PositiveBigIntegerField()),
                (
                    "content_type",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        to="contenttypes.contenttype",
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
            options={
                "ordering": ("scenario_key", "id"),
            },
        ),
        migrations.AddIndex(
            model_name="demoseedrecord",
            index=models.Index(fields=["scenario_key"], name="demo_seed_record_scenario_idx"),
        ),
        migrations.AddConstraint(
            model_name="demoseedrecord",
            constraint=models.UniqueConstraint(
                fields=("content_type", "object_id"),
                name="uniq_demo_seed_record_target",
            ),
        ),
    ]
