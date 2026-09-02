from django.db import migrations, models


def delete_driver_zone_material_rows(apps, schema_editor):
    # QA-FIN-005: the paid-materials branch is removed from the code in this
    # same change (owner decision 2026-08-26, DB is pre-production test data
    # only, confirmed 2026-09-02: delete outright, not deactivate). Order
    # matters because PaymentProduct/PaymentEntitlement use on_delete=PROTECT:
    # entitlements and checkout sessions must go first, the product last.
    PaymentProduct = apps.get_model("payments", "PaymentProduct")
    PaymentEntitlement = apps.get_model("payments", "PaymentEntitlement")
    PaymentCheckoutSession = apps.get_model("payments", "PaymentCheckoutSession")
    PaymentCommissionPolicy = apps.get_model("payments", "PaymentCommissionPolicy")
    PaymentProviderFeePolicy = apps.get_model("payments", "PaymentProviderFeePolicy")
    PaymentPromotionCode = apps.get_model("payments", "PaymentPromotionCode")
    PaymentSellerAccount = apps.get_model("payments", "PaymentSellerAccount")

    products = PaymentProduct.objects.filter(product_type="DRIVER_ZONE_MATERIAL")

    PaymentEntitlement.objects.filter(product__in=products).delete()
    # Cascades to PaymentOrder/PaymentOrderLine, PaymentTransaction,
    # PaymentCheckoutConsent, PaymentBillingDocument, PaymentComplaint,
    # PaymentRefund and PaymentPromotionRedemption for these sessions.
    PaymentCheckoutSession.objects.filter(product__in=products).delete()

    PaymentCommissionPolicy.objects.filter(product_type="DRIVER_ZONE_MATERIAL").delete()
    PaymentProviderFeePolicy.objects.filter(product_type="DRIVER_ZONE_MATERIAL").delete()
    PaymentPromotionCode.objects.filter(applies_to_product_type="DRIVER_ZONE_MATERIAL").delete()
    PaymentSellerAccount.objects.filter(account_type="AUTHOR").delete()

    products.delete()


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0033_alter_paymentproviderevent_event_type"),
    ]

    operations = [
        migrations.RunPython(
            delete_driver_zone_material_rows,
            migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="paymentcommissionpolicy",
            name="product_type",
            field=models.CharField(
                blank=True,
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
                ],
                max_length=40,
            ),
        ),
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="account_type",
            field=models.CharField(
                choices=[
                    ("PLATFORM", "Drively"),
                    ("SCHOOL", "Szkoła jazdy"),
                ],
                max_length=20,
            ),
        ),
    ]
