import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("driver_zone", "0011_driverzonepost_is_featured"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonepost",
            name="report_count",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.CreateModel(
            name="DriverZoneContentReport",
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
                    "reason",
                    models.CharField(
                        choices=[
                            ("SPAM", "Spam"),
                            ("SCAM", "Oszustwo"),
                            ("OUTDATED", "Nieaktualne"),
                            ("FACTUAL_ERROR", "Błąd merytoryczny"),
                            ("RULES_VIOLATION", "Naruszenie regulaminu"),
                            ("OTHER", "Inny powód"),
                        ],
                        max_length=32,
                    ),
                ),
                ("note", models.CharField(blank=True, max_length=500)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "post",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="content_reports",
                        to="driver_zone.driverzonepost",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="driver_zone_content_reports",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={"ordering": ("-updated_at",)},
        ),
        migrations.AddIndex(
            model_name="driverzonepost",
            index=models.Index(
                fields=["status", "kind", "report_count"],
                name="dz_post_reports_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonecontentreport",
            index=models.Index(
                fields=["post", "updated_at"],
                name="dz_content_report_post_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonecontentreport",
            index=models.Index(
                fields=["user", "updated_at"],
                name="dz_content_report_user_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="driverzonecontentreport",
            index=models.Index(
                fields=["reason", "updated_at"],
                name="dz_content_report_reason_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="driverzonecontentreport",
            constraint=models.UniqueConstraint(
                fields=("user", "post"),
                name="uniq_driver_zone_content_report",
            ),
        ),
    ]
