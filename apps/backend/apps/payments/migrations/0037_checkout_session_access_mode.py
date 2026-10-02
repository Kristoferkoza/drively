from django.db import migrations, models
from django.db.models import OuterRef, Subquery


def copy_the_access_mode(apps, schema_editor):
    """Sessions created before the copy existed take the product's access mode as it stands now."""
    session_model = apps.get_model("payments", "PaymentCheckoutSession")
    product_model = apps.get_model("payments", "PaymentProduct")
    session_model.objects.update(
        access_mode=Subquery(
            product_model.objects.filter(pk=OuterRef("product_id")).values("access_mode")[:1]
        ),
    )


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0036_checkout_session_purchase_snapshot"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentcheckoutsession",
            name="access_mode",
            field=models.CharField(
                choices=[
                    ("ONE_TIME", "Jednorazowo"),
                    ("LIFETIME", "Dożywotni dostęp"),
                    ("SUBSCRIPTION", "Subskrypcja"),
                ],
                default="",
                max_length=20,
            ),
            preserve_default=False,
        ),
        # Reversing drops the column, so there is nothing to put back.
        migrations.RunPython(copy_the_access_mode, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="paymentcheckoutsession",
            constraint=models.CheckConstraint(
                condition=models.Q(("access_mode", ""), _negated=True),
                name="payment_checkout_access_mode_set",
            ),
        ),
    ]
