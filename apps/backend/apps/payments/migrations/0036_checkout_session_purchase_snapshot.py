from django.db import migrations, models
from django.db.models import OuterRef, Subquery


def copy_what_was_bought(apps, schema_editor):
    """Sessions created before the copy existed take the product and price as they stand now."""
    session_model = apps.get_model("payments", "PaymentCheckoutSession")
    product_model = apps.get_model("payments", "PaymentProduct")
    price_model = apps.get_model("payments", "PaymentPrice")
    session_model.objects.update(
        product_type=Subquery(
            product_model.objects.filter(pk=OuterRef("product_id")).values("product_type")[:1]
        ),
        access_duration_days=Subquery(
            price_model.objects.filter(pk=OuterRef("price_id")).values("duration_days")[:1]
        ),
    )


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0035_entitlement_school_grant_source"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="access_duration_days",
            field=models.PositiveSmallIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="product_type",
            field=models.CharField(
                choices=[
                    ("COURSE_ENROLLMENT", "Zapis na kurs"),
                    ("SCHOOL_SERVICE", "Usługa szkoły"),
                    ("THEORY_ACCESS", "Dostęp do teorii"),
                    ("PREMIUM_ACCESS", "Premium Drively"),
                ],
                default="",
                max_length=40,
            ),
            preserve_default=False,
        ),
        # Reversing drops both columns, so there is nothing to put back.
        migrations.RunPython(copy_what_was_bought, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="paymentcheckoutsession",
            constraint=models.CheckConstraint(
                condition=models.Q(("product_type", ""), _negated=True),
                name="payment_checkout_product_type_set",
            ),
        ),
    ]
