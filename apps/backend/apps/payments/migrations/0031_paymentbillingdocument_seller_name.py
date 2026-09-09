from django.db import migrations, models


def backfill_seller_name(apps, schema_editor):
    """QA-FIN-002: give already-issued documents the seller name too.

    New documents get it from `issue_demo_billing_document_for_session`; this
    is the one-time catch-up for whatever was issued before that code
    existed, resolved the same way (the checkout session's seller_account).
    """
    PaymentBillingDocument = apps.get_model("payments", "PaymentBillingDocument")
    documents = PaymentBillingDocument.objects.filter(
        seller_name="",
        checkout_session__seller_account__isnull=False,
    ).select_related("checkout_session__seller_account")
    for document in documents:
        document.seller_name = document.checkout_session.seller_account.display_name
    PaymentBillingDocument.objects.bulk_update(documents, ["seller_name"])


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0030_payment_admin_group"),
    ]

    operations = [
        migrations.AddField(
            model_name="paymentbillingdocument",
            name="seller_name",
            field=models.CharField(blank=True, max_length=180),
        ),
        migrations.RunPython(backfill_seller_name, noop_reverse),
    ]
