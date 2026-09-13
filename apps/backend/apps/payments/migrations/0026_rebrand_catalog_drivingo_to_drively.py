# Take the persisted payment-catalog copy back to the current brand, a follow-up
# rather than an edit to the applied migration that moved it. Only human-readable
# fields are touched, and AlterField carries the labels into migration state.
from django.db import migrations, models

OLD = "Drivingo"
NEW = "Drively"

# model name -> text fields carrying user-facing brand copy
BRAND_FIELDS = {
    "PaymentProduct": ("name", "description"),
    "PaymentPrice": ("label",),
    "PaymentCommissionPolicy": ("name",),
    "PaymentProviderFeePolicy": ("name",),
}


def _rename(apps, old, new):
    for model_name, fields in BRAND_FIELDS.items():
        model = apps.get_model("payments", model_name)
        for field in fields:
            for row in model.objects.filter(**{f"{field}__contains": old}):
                setattr(row, field, getattr(row, field).replace(old, new))
                row.save(update_fields=[field])


def forward(apps, schema_editor):
    _rename(apps, OLD, NEW)


def backward(apps, schema_editor):
    _rename(apps, NEW, OLD)


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0025_rebrand_payment_choice_labels"),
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
        migrations.AlterField(
            model_name="paymentselleraccount",
            name="account_type",
            field=models.CharField(
                choices=[
                    ("PLATFORM", "Drively"),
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
                    ("PLATFORM_DIRECT", "Sprzedaż własna Drively"),
                ],
                default="PROVIDER_SPLIT",
                max_length=32,
            ),
        ),
        migrations.RunPython(forward, backward),
    ]
