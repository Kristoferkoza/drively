import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

ORDER_STATUS_BY_CHECKOUT_STATUS = {
    "SUCCEEDED": "PAID",
    "FAILED": "FAILED",
    "CANCELLED": "CANCELLED",
    "EXPIRED": "EXPIRED",
}


def backfill_orders(apps, schema_editor):
    PaymentCheckoutSession = apps.get_model("payments", "PaymentCheckoutSession")
    PaymentOrder = apps.get_model("payments", "PaymentOrder")
    PaymentOrderLine = apps.get_model("payments", "PaymentOrderLine")

    for session in PaymentCheckoutSession.objects.select_related("product", "price"):
        status = ORDER_STATUS_BY_CHECKOUT_STATUS.get(
            session.status,
            "PENDING_PAYMENT",
        )
        order, _created = PaymentOrder.objects.update_or_create(
            checkout_session=session,
            defaults={
                "user": session.user,
                "status": status,
                "amount": session.amount,
                "currency": session.currency,
                "platform_fee_amount": session.platform_fee_amount,
                "seller_amount": session.seller_amount,
                "source_type": session.source_type,
                "source_id": session.source_id,
                "source_label": session.source_label,
                "paid_at": session.completed_at if status == "PAID" else None,
                "closed_at": (
                    session.completed_at
                    if status in {"PAID", "FAILED", "CANCELLED", "EXPIRED"}
                    else None
                ),
                "expires_at": session.expires_at,
                "metadata": {
                    "checkoutSessionUuid": str(session.uuid),
                    "providerReference": session.provider_reference,
                    "backfilled": True,
                },
            },
        )
        label = session.source_label
        if not label and session.price_id:
            label = session.price.label
        if not label:
            label = session.product.name

        PaymentOrderLine.objects.update_or_create(
            order=order,
            line_key="primary",
            defaults={
                "product": session.product,
                "price": session.price,
                "label": label,
                "quantity": 1,
                "unit_amount": session.amount,
                "total_amount": session.amount,
                "currency": session.currency,
                "source_type": session.source_type,
                "source_id": session.source_id,
                "metadata": {
                    "priceCode": session.price.code if session.price_id else "",
                    "productCode": session.product.code,
                    "sourceLabel": session.source_label,
                    "backfilled": True,
                },
            },
        )


class Migration(migrations.Migration):
    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("payments", "0008_sync_subscription_catalog_prices"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaymentOrder",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "uuid",
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("DRAFT", "Szkic"),
                            ("PENDING_PAYMENT", "Oczekuje na płatność"),
                            ("PAID", "Opłacone"),
                            ("FAILED", "Odrzucone"),
                            ("CANCELLED", "Anulowane"),
                            ("EXPIRED", "Wygasłe"),
                            ("REFUNDED", "Zwrócone"),
                            ("PARTIALLY_REFUNDED", "Częściowo zwrócone"),
                        ],
                        default="PENDING_PAYMENT",
                        max_length=24,
                    ),
                ),
                ("amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("platform_fee_amount", models.PositiveIntegerField(default=0)),
                ("seller_amount", models.PositiveIntegerField(default=0)),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                ("source_label", models.CharField(blank=True, max_length=180)),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("closed_at", models.DateTimeField(blank=True, null=True)),
                ("expires_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "checkout_session",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="order",
                        to="payments.paymentcheckoutsession",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="payment_orders",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ("-created_at",),
            },
        ),
        migrations.CreateModel(
            name="PaymentOrderLine",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "uuid",
                    models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
                ),
                ("line_key", models.CharField(default="primary", max_length=80)),
                ("label", models.CharField(max_length=180)),
                ("quantity", models.PositiveSmallIntegerField(default=1)),
                ("unit_amount", models.PositiveIntegerField()),
                ("total_amount", models.PositiveIntegerField()),
                ("currency", models.CharField(default="PLN", max_length=3)),
                ("source_type", models.CharField(blank=True, max_length=60)),
                ("source_id", models.CharField(blank=True, max_length=120)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "order",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="lines",
                        to="payments.paymentorder",
                    ),
                ),
                (
                    "price",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="order_lines",
                        to="payments.paymentprice",
                    ),
                ),
                (
                    "product",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="order_lines",
                        to="payments.paymentproduct",
                    ),
                ),
            ],
            options={
                "ordering": ("created_at", "id"),
            },
        ),
        migrations.AddIndex(
            model_name="paymentorder",
            index=models.Index(
                fields=["user", "status", "created_at"],
                name="payments_pa_user_id_0f8ab3_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentorder",
            index=models.Index(
                fields=["status", "paid_at"],
                name="payments_pa_status_9d6d8c_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentorder",
            index=models.Index(
                fields=["source_type", "source_id"],
                name="payments_pa_source__12a9d3_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentorderline",
            index=models.Index(
                fields=["order", "line_key"],
                name="payments_pa_order_i_7b4b16_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentorderline",
            index=models.Index(
                fields=["product"],
                name="payments_pa_product_c8ef1a_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="paymentorderline",
            index=models.Index(
                fields=["source_type", "source_id"],
                name="payments_pa_source__b7c41e_idx",
            ),
        ),
        migrations.AddConstraint(
            model_name="paymentorderline",
            constraint=models.UniqueConstraint(
                fields=("order", "line_key"),
                name="uniq_payment_order_line_key",
            ),
        ),
        migrations.AlterField(
            model_name="paymentproviderevent",
            name="event_type",
            field=models.CharField(
                choices=[
                    ("CHECKOUT_CREATED", "Utworzenie checkoutu"),
                    ("ORDER_CREATED", "Utworzenie zamówienia"),
                    ("TRANSACTION_CREATED", "Utworzenie transakcji"),
                    ("ENTITLEMENT_GRANTED", "Nadanie dostępu"),
                    ("SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"),
                ],
                max_length=40,
            ),
        ),
        migrations.RunPython(backfill_orders, migrations.RunPython.noop),
    ]
