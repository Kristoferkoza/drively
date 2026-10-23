import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0040_seller_account_defaults_await_approval"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="payout",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="checkout_sessions",
                to="payments.paymentpayout",
            ),
        ),
    ]
