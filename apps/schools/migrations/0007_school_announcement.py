import uuid

import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("schools", "0006_driving_lesson"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="SchoolAnnouncement",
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
                ("title", models.CharField(max_length=150)),
                ("content", models.TextField()),
                ("pinned", models.BooleanField(default=False)),
                (
                    "visibility",
                    models.CharField(
                        choices=[("STAFF", "Pracownicy"), ("PUBLIC", "Publiczne")],
                        default="STAFF",
                        max_length=20,
                    ),
                ),
                (
                    "published_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                ("edited_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "author",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="school_announcements",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "school",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="announcements",
                        to="schools.drivingschool",
                    ),
                ),
            ],
            options={
                "ordering": ("-pinned", "-published_at", "-created_at"),
                "indexes": [
                    models.Index(
                        fields=["school", "visibility", "pinned", "published_at"],
                        name="school_announcement_list_idx",
                    ),
                    models.Index(fields=["author", "published_at"], name="school_ann_author_idx"),
                ],
            },
        ),
    ]
