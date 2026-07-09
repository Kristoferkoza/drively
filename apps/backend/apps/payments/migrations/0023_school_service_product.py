from django.db import migrations, models


def seed_school_service_product(apps, schema_editor):
    PaymentProduct = apps.get_model("payments", "PaymentProduct")
    PaymentCommissionPolicy = apps.get_model("payments", "PaymentCommissionPolicy")

    PaymentProduct.objects.update_or_create(
        code="school-service",
        defaults={
            "name": "Usługa dodatkowa szkoły",
            "description": (
                "Jednorazowa płatność za usługę dodatkową oferowaną przez szkołę jazdy."
            ),
            "product_type": "SCHOOL_SERVICE",
            "access_mode": "ONE_TIME",
            "is_active": True,
            "metadata": {},
        },
    )
    PaymentCommissionPolicy.objects.update_or_create(
        code="school-service-default",
        defaults={
            "name": "Domyślna prowizja Drively od usługi szkoły",
            "product_type": "SCHOOL_SERVICE",
            "source_type": "",
            "source_id": "",
            "rate": "1.50",
            "fixed_fee_amount": 0,
            "min_fee_amount": 0,
            "max_fee_amount": None,
            "currency": "PLN",
            "priority": 100,
            "is_active": True,
            "metadata": {
                "description": "Standardowa prowizja 1,5% od usług dodatkowych szkoły.",
            },
        },
    )


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0022_stabilize_index_names"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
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
                    ("PREMIUM_ACCESS", "Premium Drively"),
                    ("DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"),
                ],
                max_length=40,
            ),
        ),
        migrations.RunPython(seed_school_service_product, migrations.RunPython.noop),
    ]
