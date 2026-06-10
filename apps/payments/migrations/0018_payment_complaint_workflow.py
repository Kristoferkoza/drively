import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0017_payment_complaints"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcomplaint",
            name="handled_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="paymentcomplaint",
            name="handled_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="handled_payment_complaints",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddIndex(
            model_name="paymentcomplaint",
            index=models.Index(
                fields=["handled_by", "status"],
                name="payments_pa_handled_6c7c51_idx",
            ),
        ),
    ]
