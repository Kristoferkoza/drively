# Generated for Drively subscription catalog price synchronization.

from django.db import migrations

SUBSCRIPTION_PRICES = {
    "theory-14-days": 10,
    "theory-monthly": 15,
    "theory-quarterly": 30,
    "theory-yearly": 75,
}


def sync_subscription_prices(apps, schema_editor):
    PaymentPrice = apps.get_model("payments", "PaymentPrice")
    for code, amount in SUBSCRIPTION_PRICES.items():
        PaymentPrice.objects.filter(code=code).update(amount=amount)


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0007_commission_policies"),
    ]

    operations = [
        migrations.RunPython(sync_subscription_prices, migrations.RunPython.noop),
    ]
