import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0023_school_service_product"),
        ("schools", "0025_service_order_fulfillment_status"),
    ]

    operations = [
        migrations.AlterField(
            model_name="schoolserviceorder",
            name="checkout_session",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="school_service_orders",
                to="payments.paymentcheckoutsession",
            ),
        ),
        migrations.AddConstraint(
            model_name="schoolserviceorder",
            constraint=models.UniqueConstraint(
                fields=("checkout_session", "service"),
                name="svc_order_checkout_svc_uniq",
            ),
        ),
    ]
