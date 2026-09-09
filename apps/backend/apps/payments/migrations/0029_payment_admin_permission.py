from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0028_seller_company_data"),
    ]

    operations = [
        migrations.AlterModelOptions(
            name="paymentproduct",
            options={
                "ordering": ("product_type", "name"),
                "permissions": [("manage_payment_admin", "Can manage payment administration")],
            },
        ),
    ]
