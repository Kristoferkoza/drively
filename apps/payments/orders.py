from django.utils import timezone

from .choices import CheckoutSessionStatus, PaymentOrderStatus, PaymentProviderEventType
from .events import build_provider_event_id, record_provider_event
from .models import PaymentCheckoutSession, PaymentOrder, PaymentOrderLine


def get_order_status_for_checkout_status(status: str) -> str:
    if status == CheckoutSessionStatus.SUCCEEDED:
        return PaymentOrderStatus.PAID
    if status == CheckoutSessionStatus.FAILED:
        return PaymentOrderStatus.FAILED
    if status == CheckoutSessionStatus.CANCELLED:
        return PaymentOrderStatus.CANCELLED
    if status == CheckoutSessionStatus.EXPIRED:
        return PaymentOrderStatus.EXPIRED
    return PaymentOrderStatus.PENDING_PAYMENT


def get_order_closed_at_for_session(
    *,
    session: PaymentCheckoutSession,
    status: str,
):
    if status not in (
        PaymentOrderStatus.PAID,
        PaymentOrderStatus.FAILED,
        PaymentOrderStatus.CANCELLED,
        PaymentOrderStatus.EXPIRED,
    ):
        return None
    return session.completed_at or timezone.now()


def ensure_order_for_session(session: PaymentCheckoutSession) -> PaymentOrder:
    status = get_order_status_for_checkout_status(session.status)
    order, created = PaymentOrder.objects.update_or_create(
        checkout_session=session,
        defaults={
            "user": session.user,
            "status": status,
            "amount": session.amount,
            "currency": session.currency,
            "platform_fee_amount": session.platform_fee_amount,
            "provider_fee_amount": session.provider_fee_amount,
            "seller_amount": session.seller_amount,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "source_label": session.source_label,
            "paid_at": session.completed_at
            if status == PaymentOrderStatus.PAID
            else None,
            "closed_at": get_order_closed_at_for_session(
                session=session,
                status=status,
            ),
            "expires_at": session.expires_at,
            "metadata": {
                "checkoutSessionUuid": str(session.uuid),
                "providerReference": session.provider_reference,
                "sellerAccountUuid": str(session.seller_account.uuid)
                if session.seller_account_id
                else None,
            },
        },
    )
    ensure_primary_order_line_for_session(order=order, session=session)

    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.ORDER_CREATED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=PaymentProviderEventType.ORDER_CREATED,
            ),
            checkout_session=session,
            payload={
                "orderUuid": str(order.uuid),
                "status": order.status,
                "amount": order.amount,
                "currency": order.currency,
            },
        )

    return order


def ensure_primary_order_line_for_session(
    *,
    order: PaymentOrder,
    session: PaymentCheckoutSession,
) -> PaymentOrderLine:
    line_label = session.source_label or (
        session.price.label if session.price_id else session.product.name
    )
    line_quantity = 1
    unit_amount = session.amount
    if session.source_type == "school_service":
        line_quantity = int((session.metadata or {}).get("quantity", 1))
        unit_amount = int((session.metadata or {}).get("unitPrice", session.amount))

    line, _created = PaymentOrderLine.objects.update_or_create(
        order=order,
        line_key="primary",
        defaults={
            "product": session.product,
            "price": session.price,
            "label": line_label,
            "quantity": line_quantity,
            "unit_amount": unit_amount,
            "total_amount": session.amount,
            "currency": session.currency,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "metadata": {
                "priceCode": session.price.code if session.price_id else "",
                "productCode": session.product.code,
                "sourceLabel": session.source_label,
                "quantity": line_quantity,
                "unitAmount": unit_amount,
            },
        },
    )
    return line
