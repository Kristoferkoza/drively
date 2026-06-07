from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("driver_zone", "0012_driver_zone_content_reports"),
    ]

    operations = [
        migrations.AddField(
            model_name="driverzonecontentreport",
            name="status",
            field=models.CharField(
                choices=[("OPEN", "Otwarte"), ("RESOLVED", "Rozwiązane")],
                default="OPEN",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="driverzonecontentreport",
            name="resolved_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="driverzonecontentreport",
            name="resolved_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="resolved_driver_zone_content_reports",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="driverzonecontentreport",
            name="resolution_note",
            field=models.CharField(blank=True, max_length=500),
        ),
        migrations.AddIndex(
            model_name="driverzonecontentreport",
            index=models.Index(
                fields=["status", "updated_at"],
                name="dz_content_report_status_idx",
            ),
        ),
    ]
