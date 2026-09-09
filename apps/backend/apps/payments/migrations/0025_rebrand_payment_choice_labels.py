from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0024_rebrand_catalog_drively_to_drivingo"),
    ]

    operations = [
        migrations.AlterField(
            model_name="paymentcommissionpolicy",
            name="product_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drivingo"),
                    ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="paymentproduct",
            name="product_type",
            field=models.CharField(
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drivingo"),
                    ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="paymentpromotioncode",
            name="applies_to_product_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drivingo"),
                    ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="paymentproviderfeepolicy",
            name="product_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drivingo"),
                    ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="account_type",
            field=models.CharField(
                choices=[
                    ("PLATFORM", "Drivingo"),
                    ("SCHOOL", "Szkoła jazdy"),
                    ("AUTHOR", "Autor materiałów"),
                ],
                max_length=20,
            ),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="settlement_model",
            field=models.CharField(
                choices=[
                    ("PROVIDER_SPLIT", "Split payment u operatora"),
                    ("PLATFORM_DIRECT", "Sprzedaż własna Drivingo"),
                ],
                default="PROVIDER_SPLIT",
                max_length=32,
            ),
        ),
    ]
