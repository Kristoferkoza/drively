import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0024_driver_zone_author_filter_index"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="DriverZonePostStatusHistory",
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
                    "old_status",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("PENDING", "Do weryfikacji"),
                            ("CHANGES_REQUESTED", "Wymaga poprawek"),
                            ("PUBLISHED", "Opublikowany"),
                            ("REJECTED", "Odrzucony"),
                            ("ARCHIVED", "Zarchiwizowany"),
                        ],
                        max_length=20,
                    ),
                ),
                (
                    "new_status",
                    models.CharField(
                        choices=[
                            ("PENDING", "Do weryfikacji"),
                            ("CHANGES_REQUESTED", "Wymaga poprawek"),
                            ("PUBLISHED", "Opublikowany"),
                            ("REJECTED", "Odrzucony"),
                            ("ARCHIVED", "Zarchiwizowany"),
                        ],
                        max_length=20,
                    ),
                ),
                ("note", models.CharField(blank=True, max_length=500)),
                (
                    "rejection_reason",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("SPAM", "Spam"),
                            ("LOW_QUALITY", "Niska jakość"),
                            ("WRONG_CATEGORY", "Błędna kategoria"),
                            ("UNCLEAR_OFFER", "Niejasna oferta"),
                            ("RULES_VIOLATION", "Naruszenie regulaminu"),
                            ("MISSING_AUTHOR_DATA", "Brak danych autora"),
                            ("OTHER", "Inny powód"),
                        ],
                        max_length=40,
                    ),
                ),
                (
                    "created_at",
                    models.DateTimeField(default=django.utils.timezone.now),
                ),
                (
                    "actor",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.SET_NULL,
                        related_name="driver_zone_status_changes",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "post",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="status_history",
                        to="driver_zone.driverzonepost",
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at", "-id"),
            },
        ),
        migrations.AddIndex(
            model_name="driverzonepoststatushistory",
            index=models.Index(
                fields=["post", "-created_at"],
                name="dz_post_status_hist_post_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepoststatushistory",
            index=models.Index(
                fields=["actor", "-created_at"],
                name="dz_post_status_hist_actor_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonepoststatushistory",
            index=models.Index(
                fields=["new_status", "-created_at"],
                name="dz_post_status_hist_state_idx",
            ),
        ),
    ]
