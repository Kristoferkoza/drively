from django.db import migrations, models
from django.db.models import Max, Sum


def backfill_course_payment_refund_state(apps, schema_editor):
    """Mirror already-existing SUCCEEDED refunds onto CoursePayment (FIN-01).

    Databases seeded before this migration hold refund rows whose schools-side
    payment still says SUCCEEDED. The linkage is the shared provider_reference
    between the checkout session and the payment.
    """
    CoursePayment = apps.get_model("schools", "CoursePayment")
    PaymentRefund = apps.get_model("payments", "PaymentRefund")

    totals = (
        PaymentRefund.objects.filter(status="SUCCEEDED", checkout_session__isnull=False)
        .values("checkout_session__provider_reference")
        .annotate(amount=Sum("amount"), last_processed_at=Max("processed_at"))
    )
    for row in totals:
        payment = CoursePayment.objects.filter(
            provider_reference=row["checkout_session__provider_reference"],
            status="SUCCEEDED",
        ).first()
        if payment is None:
            continue
        refunded_amount = min(row["amount"] or 0, payment.amount)
        if refunded_amount <= 0:
            continue
        payment.refunded_amount = refunded_amount
        payment.refunded_at = row["last_processed_at"]
        payment.status = "REFUNDED" if refunded_amount >= payment.amount else "PARTIALLY_REFUNDED"
        payment.save(update_fields=("refunded_amount", "refunded_at", "status"))


def reverse_course_payment_refund_state(apps, schema_editor):
    CoursePayment = apps.get_model("schools", "CoursePayment")
    CoursePayment.objects.filter(status__in=("REFUNDED", "PARTIALLY_REFUNDED")).update(
        status="SUCCEEDED",
        refunded_amount=0,
        refunded_at=None,
    )


class Migration(migrations.Migration):

    dependencies = [
        ("payments", "0026_rebrand_catalog_drivingo_to_drively"),
        ("schools", "0076_course_enrollment_source"),
    ]

    operations = [
        migrations.AddField(
            model_name="coursepayment",
            name="refunded_amount",
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name="coursepayment",
            name="refunded_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="coursepayment",
            name="status",
            field=models.CharField(
                choices=[
                    ("SUCCEEDED", "Opłacona"),
                    ("FAILED", "Odrzucona"),
                    ("PARTIALLY_REFUNDED", "Częściowo zwrócona"),
                    ("REFUNDED", "Zwrócona"),
                ],
                default="SUCCEEDED",
                max_length=20,
            ),
        ),
        migrations.RunPython(
            backfill_course_payment_refund_state,
            reverse_course_payment_refund_state,
        ),
    ]
