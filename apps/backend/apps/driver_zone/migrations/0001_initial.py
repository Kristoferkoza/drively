import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZonePost",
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
                (
                    "kind",
                    models.CharField(
                        choices=[
                            ("EDUCATIONAL_MATERIAL", "Materiał edukacyjny"),
                            ("LEGAL_UPDATE", "Aktualność prawna"),
                            ("JOB_OFFER", "Oferta pracy"),
                        ],
                        max_length=32,
                    ),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Do weryfikacji"),
                            ("PUBLISHED", "Opublikowany"),
                            ("REJECTED", "Odrzucony"),
                            ("ARCHIVED", "Zarchiwizowany"),
                        ],
                        default="PENDING",
                        max_length=20,
                    ),
                ),
                ("title", models.CharField(max_length=180)),
                ("excerpt", models.CharField(max_length=280)),
                ("content", models.TextField()),
                ("author_name", models.CharField(blank=True, max_length=150)),
                ("organization_name", models.CharField(blank=True, max_length=150)),
                ("source_label", models.CharField(blank=True, max_length=120)),
                ("source_url", models.URLField(blank=True)),
                ("external_url", models.URLField(blank=True)),
                ("city", models.CharField(blank=True, max_length=120)),
                ("published_at", models.DateTimeField(blank=True, null=True)),
                ("reviewed_at", models.DateTimeField(blank=True, null=True)),
                ("moderation_note", models.CharField(blank=True, max_length=255)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "author",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="driver_zone_posts",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "reviewed_by",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="reviewed_driver_zone_posts",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-published_at", "-created_at"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "published_at"],
                name="dz_post_state_kind_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(fields=["author", "created_at"], name="dz_post_author_idx"),
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(fields=["uuid"], name="dz_post_uuid_idx"),
        ),
    ]
