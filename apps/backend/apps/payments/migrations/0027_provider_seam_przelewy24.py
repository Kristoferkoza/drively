from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0026_rebrand_catalog_drivingo_to_drively"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="provider_checkout_url",
            field=models.URLField(blank=True, max_length=500),
        ),
        migrations.AlterField(
            model_name="paymentcheckoutsession",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="paymentproviderfeepolicy",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="paymentrefund",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="paymenttransaction",
            name="provider",
            field=models.CharField(
                choices=[
                    ("DEMO", "Demo"),
                    ("PRZELEWY24", "Przelewy24"),
                    ("MANUAL", "Ręczna"),
                    ("EXTERNAL", "Zewnętrzna"),
                ],
                default="DEMO",
                max_length=32,
            ),
        ),
    ]
