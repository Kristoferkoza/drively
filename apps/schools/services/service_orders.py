from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from ..models import (
    DrivingHourBalance,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)


def get_single_service_category(service):
    categories = list(service.categories.order_by("display_order", "code")[:2])
    if len(categories) == 1:
        return categories[0]
    return None


def get_initial_fulfillment_status(service):
    if service.fulfillment_type in (
        SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        SchoolServiceFulfillmentType.NONE,
    ):
        return SchoolServiceOrderFulfillmentStatus.COMPLETED
    return SchoolServiceOrderFulfillmentStatus.PENDING


def get_initial_fulfilled_at(service, completed_at):
    if (
        get_initial_fulfillment_status(service)
        == SchoolServiceOrderFulfillmentStatus.COMPLETED
    ):
        return completed_at or timezone.now()
    return None


def build_service_order_defaults(session, service, metadata, quantity, unit_price):
    return {
        "user": session.user,
        "school": service.school,
        "service": service,
        "status": SchoolServiceOrderStatus.PAID,
        "fulfillment_status": get_initial_fulfillment_status(service),
        "fulfilled_at": get_initial_fulfilled_at(service, session.completed_at),
        "service_type": service.service_type,
        "fulfillment_type": service.fulfillment_type,
        "quantity": quantity,
        "unit_label": metadata.get("unitLabel") or service.unit_label,
        "unit_price": unit_price,
        "total_amount": int(metadata.get("serviceAmount") or session.amount),
        "source_label": session.source_label,
        "paid_at": session.completed_at,
        "metadata": {
            "checkoutSessionUuid": str(session.uuid),
            "providerReference": session.provider_reference,
            "schoolUuid": str(service.school.uuid),
            "serviceUuid": str(service.uuid),
            "purchaseContext": metadata.get("purchaseContext") or "STANDALONE",
            "hasSchoolCourse": bool(metadata.get("hasSchoolCourse")),
        },
    }


def sync_service_order_snapshot(order, defaults):
    immutable_fulfillment_fields = {
        "fulfillment_status",
        "fulfilled_at",
    }
    update_fields = []
    for field_name, value in defaults.items():
        if field_name in immutable_fulfillment_fields:
            continue
        if getattr(order, field_name) != value:
            setattr(order, field_name, value)
            update_fields.append(field_name)
    if update_fields:
        update_fields.append("updated_at")
        order.save(update_fields=update_fields)


@transaction.atomic
def ensure_school_service_order_for_session(session):
    if session.source_type != "school_service" or not session.source_id:
        return None

    service = get_object_or_404(
        SchoolService.objects.select_related("school").prefetch_related("categories"),
        uuid=session.source_id,
    )
    metadata = session.metadata or {}
    quantity = int(metadata.get("quantity") or 1)
    unit_price = int(metadata.get("unitPrice") or session.amount)
    defaults = build_service_order_defaults(
        session,
        service,
        metadata,
        quantity,
        unit_price,
    )

    order, created = SchoolServiceOrder.objects.get_or_create(
        checkout_session=session,
        defaults=defaults,
    )
    if not created:
        sync_service_order_snapshot(order, defaults)

    if service.fulfillment_type == SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE:
        DrivingHourBalance.objects.update_or_create(
            service_order=order,
            defaults={
                "user": session.user,
                "school": service.school,
                "service": service,
                "category": get_single_service_category(service),
                "purchased_units": quantity,
                "unit_label": service.unit_label,
                "expires_at": None,
            },
        )

    return order
