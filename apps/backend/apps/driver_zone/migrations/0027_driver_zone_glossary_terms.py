import uuid

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0026_job_offer_renewal_notifications"),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZoneGlossaryTerm",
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
                (
                    "uuid",
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                ("slug", models.SlugField(max_length=80, unique=True)),
                ("term", models.CharField(max_length=120)),
                ("short_description", models.CharField(max_length=320)),
                ("description", models.TextField(blank=True)),
                ("category", models.CharField(blank=True, max_length=80)),
                ("source_label", models.CharField(blank=True, max_length=120)),
                ("source_url", models.URLField(blank=True)),
                ("is_active", models.BooleanField(default=True)),
                ("order", models.PositiveSmallIntegerField(default=100)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
            ],
            options={
                "ordering": ("order", "term"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzoneglossaryterm",
            index=models.Index(
                fields=["is_active", "order"],
                name="dz_glossary_active_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzoneglossaryterm",
            index=models.Index(fields=["slug"], name="dz_glossary_slug_idx"),
        ),
    ]
