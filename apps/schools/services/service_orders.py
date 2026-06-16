from django.db import transaction
from django.shortcuts import get_object_or_404

from ..models import (
    DrivingHourBalance,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
)


def get_single_service_category(service):
    categories = list(service.categories.order_by("display_order", "code")[:2])
    if len(categories) == 1:
        return categories[0]
    return None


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

    order, _created = SchoolServiceOrder.objects.update_or_create(
        checkout_session=session,
        defaults={
            "user": session.user,
            "school": service.school,
            "service": service,
            "status": SchoolServiceOrderStatus.PAID,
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
        },
    )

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
