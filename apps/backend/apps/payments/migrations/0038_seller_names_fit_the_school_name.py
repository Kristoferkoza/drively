from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0037_checkout_session_access_mode"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentbillingdocument",
            name="seller_name",
            field=models.CharField(blank=True, max_length=255),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="display_name",
            field=models.CharField(max_length=255),
        ),
    ]
