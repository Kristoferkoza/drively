import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0014_subscription_expiration_event_type"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymententitlement",
            name="grant_source",
            field=models.CharField(
                choices=[
                    ("CHECKOUT", "Checkout"),
                    ("MANUAL", "Ręczny grant"),
                    ("PROMOTION", "Promocja"),
                    ("SUPPORT", "Obsługa klienta"),
                ],
                default="CHECKOUT",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="paymententitlement",
            name="granted_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="manual_payment_entitlement_grants",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.AddField(
            model_name="paymententitlement",
            name="grant_reason",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AddField(
            model_name="paymententitlement",
            name="grant_reference",
            field=models.CharField(blank=True, max_length=120),
        ),
        migrations.AddIndex(
            model_name="paymententitlement",
            index=models.Index(
                fields=["grant_source", "status"],
                name="payments_pa_grant__35f5a3_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymententitlement",
            index=models.Index(
                fields=["granted_by", "created_at"],
                name="payments_pa_grante_2b9552_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymententitlement",
            index=models.Index(
                fields=["grant_reference"],
                name="payments_pa_grant__bb78cf_idx",
            ),
        ),
    ]
