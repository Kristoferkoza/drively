from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("schools", "0024_service_orders_driving_hour_balances"),
    ]

    operations = [
        migrations.AddField(
            model_name="schoolserviceorder",
            name="fulfilled_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="schoolserviceorder",
            name="fulfillment_note",
            field=models.CharField(blank=True, max_length=1000),
        ),
        migrations.AddField(
            model_name="schoolserviceorder",
            name="fulfillment_status",
            field=models.CharField(
                choices=[
                    ("PENDING", "Do realizacji"),
                    ("IN_PROGRESS", "W realizacji"),
                    ("COMPLETED", "Zrealizowane"),
                    ("CANCELLED", "Anulowane"),
                ],
                default="PENDING",
                max_length=20,
            ),
        ),
        migrations.AddIndex(
            model_name="schoolserviceorder",
            index=models.Index(
                fields=["school", "fulfillment_status"],
                name="svc_order_fulfill_status_idx",
            ),
        ),
    ]
