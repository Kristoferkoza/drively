from django.utils import timezone

from .choices import CheckoutSessionStatus, PaymentOrderStatus, PaymentProviderEventType
from .constants import SCHOOL_SERVICE_PRODUCT_CODE
from .events import build_provider_event_id, record_provider_event
from .models import PaymentCheckoutSession, PaymentOrder, PaymentOrderLine, PaymentProduct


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
    ensure_order_lines_for_session(order=order, session=session)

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


def ensure_order_lines_for_session(
    *,
    order: PaymentOrder,
    session: PaymentCheckoutSession,
) -> None:
    if session.source_type == "course_enrollment" and _has_course_checkout_line_items(
        session,
    ):
        ensure_course_enrollment_order_lines(order=order, session=session)
        return

    if session.source_type == "school_service" and _has_school_service_checkout_line_items(
        session,
    ):
        ensure_school_service_order_lines(order=order, session=session)
        return

    ensure_primary_order_line_for_session(order=order, session=session)
    order.lines.exclude(line_key="primary").delete()


def _has_course_checkout_line_items(session: PaymentCheckoutSession) -> bool:
    metadata = session.metadata or {}
    return any(
        key in metadata
        for key in (
            "courseBaseAmount",
            "serviceAddons",
        )
    )


def _has_school_service_checkout_line_items(session: PaymentCheckoutSession) -> bool:
    metadata = session.metadata or {}
    return bool(metadata.get("serviceItems"))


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


def ensure_school_service_order_lines(
    *,
    order: PaymentOrder,
    session: PaymentCheckoutSession,
) -> None:
    metadata = session.metadata or {}
    service_items = metadata.get("serviceItems") or []
    service_product = get_school_service_product() or session.product
    gross_items = []
    for item in service_items:
        quantity = int(item.get("quantity") or 1)
        unit_amount = int(item.get("unitPrice") or 0)
        gross_amount = int(item.get("totalPrice") or unit_amount * quantity)
        service_uuid = str(item.get("uuid") or "")
        gross_items.append(
            {
                "line_key": f"school-service:{service_uuid}",
                "product": service_product,
                "price": None,
                "label": str(item.get("name") or session.source_label)[:180],
                "quantity": quantity,
                "unit_amount": unit_amount,
                "gross_amount": gross_amount,
                "source_type": "school_service",
                "source_id": service_uuid,
                "metadata": {
                    "lineType": "school_service_standalone",
                    "purchaseContext": "STANDALONE",
                    "schoolUuid": metadata.get("schoolUuid", ""),
                    "serviceUuid": service_uuid,
                    "serviceType": item.get("serviceType", ""),
                    "fulfillmentType": item.get("fulfillmentType", ""),
                    "quantity": quantity,
                    "unitLabel": item.get("unitLabel", "szt."),
                    "unitAmount": unit_amount,
                    "grossAmount": gross_amount,
                    "hasSchoolCourse": bool(item.get("hasSchoolCourse")),
                },
            }
        )

    discounted_totals = allocate_discounted_line_totals(
        session_amount=session.amount,
        gross_amounts=[item["gross_amount"] for item in gross_items],
    )
    active_line_keys = set()
    for item, total_amount in zip(gross_items, discounted_totals, strict=True):
        active_line_keys.add(item["line_key"])
        PaymentOrderLine.objects.update_or_create(
            order=order,
            line_key=item["line_key"],
            defaults={
                "product": item["product"],
                "price": item["price"],
                "label": item["label"],
                "quantity": item["quantity"],
                "unit_amount": item["unit_amount"],
                "total_amount": total_amount,
                "currency": session.currency,
                "source_type": item["source_type"],
                "source_id": item["source_id"],
                "metadata": {
                    **item["metadata"],
                    "paidAmount": total_amount,
                    "promotionDiscountAmount": max(
                        item["gross_amount"] - total_amount,
                        0,
                    ),
                },
            },
        )

    order.lines.exclude(line_key__in=active_line_keys).delete()


def ensure_course_enrollment_order_lines(
    *,
    order: PaymentOrder,
    session: PaymentCheckoutSession,
) -> None:
    metadata = session.metadata or {}
    service_product = get_school_service_product() or session.product
    course_base_amount = int(metadata.get("courseBaseAmount", session.amount))
    gross_items = [
        {
            "line_key": "primary",
            "product": session.product,
            "price": session.price,
            "label": session.source_label or session.product.name,
            "quantity": 1,
            "unit_amount": course_base_amount,
            "gross_amount": course_base_amount,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "metadata": {
                "priceCode": session.price.code if session.price_id else "",
                "productCode": session.product.code,
                "sourceLabel": session.source_label,
                "lineType": "course_enrollment",
                "courseOfferUuid": metadata.get("courseOfferUuid", session.source_id),
                "courseVariantUuid": metadata.get("courseVariantUuid", ""),
                "courseBaseAmount": course_base_amount,
                "theoryOption": metadata.get("theoryOption") or {},
            },
        }
    ]

    for addon in metadata.get("serviceAddons") or []:
        gross_items.append(
            {
                "line_key": f"school-service:{addon['uuid']}",
                "product": service_product,
                "price": None,
                "label": addon["name"][:180],
                "quantity": int(addon["quantity"]),
                "unit_amount": int(addon["unitPrice"]),
                "gross_amount": int(addon["totalPrice"]),
                "source_type": "school_service",
                "source_id": str(addon["uuid"]),
                "metadata": {
                    "lineType": "school_service_addon",
                    "purchaseContext": "COURSE_ADDON",
                    "courseOfferUuid": metadata.get("courseOfferUuid", session.source_id),
                    "serviceUuid": str(addon["uuid"]),
                    "serviceType": addon.get("serviceType", ""),
                    "fulfillmentType": addon.get("fulfillmentType", ""),
                    "quantity": int(addon["quantity"]),
                    "unitLabel": addon.get("unitLabel", "szt."),
                    "unitAmount": int(addon["unitPrice"]),
                    "grossAmount": int(addon["totalPrice"]),
                },
            }
        )

    discounted_totals = allocate_discounted_line_totals(
        session_amount=session.amount,
        gross_amounts=[item["gross_amount"] for item in gross_items],
    )
    active_line_keys = set()
    for item, total_amount in zip(gross_items, discounted_totals, strict=True):
        active_line_keys.add(item["line_key"])
        PaymentOrderLine.objects.update_or_create(
            order=order,
            line_key=item["line_key"],
            defaults={
                "product": item["product"],
                "price": item["price"],
                "label": item["label"],
                "quantity": item["quantity"],
                "unit_amount": item["unit_amount"],
                "total_amount": total_amount,
                "currency": session.currency,
                "source_type": item["source_type"],
                "source_id": item["source_id"],
                "metadata": {
                    **item["metadata"],
                    "paidAmount": total_amount,
                    "promotionDiscountAmount": max(
                        item["gross_amount"] - total_amount,
                        0,
                    ),
                },
            },
        )

    order.lines.exclude(line_key__in=active_line_keys).delete()


def allocate_discounted_line_totals(
    *,
    session_amount: int,
    gross_amounts: list[int],
) -> list[int]:
    gross_total = sum(gross_amounts)
    if not gross_amounts:
        return []
    if gross_total <= 0:
        return [session_amount, *([0] * (len(gross_amounts) - 1))]
    if session_amount == gross_total:
        return gross_amounts

    allocated = []
    running_total = 0
    for gross_amount in gross_amounts[:-1]:
        total_amount = max((session_amount * gross_amount) // gross_total, 0)
        allocated.append(total_amount)
        running_total += total_amount
    allocated.append(max(session_amount - running_total, 0))
    return allocated


def get_school_service_product():
    return PaymentProduct.objects.filter(code=SCHOOL_SERVICE_PRODUCT_CODE).first()
