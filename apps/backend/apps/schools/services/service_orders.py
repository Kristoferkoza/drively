from django.core.exceptions import ObjectDoesNotExist
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone

from apps.licensing.models import LicenseCategory

from ..models import (
    DrivingHourBalance,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)
from ..selectors.branch_scope import apply_branch_scope_or_unfiled


def get_service_balance_category(service, *, category_code: str = ""):
    if category_code:
        category = service.categories.filter(code=category_code).first()
        if category is not None:
            return category
        category = LicenseCategory.objects.filter(code=category_code).first()
        if category is not None:
            return category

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
    if get_initial_fulfillment_status(service) == SchoolServiceOrderFulfillmentStatus.COMPLETED:
        return completed_at or timezone.now()
    return None


def get_paid_total_amount_for_service(
    *,
    session,
    service_uuid: str,
    fallback_total_amount: int,
) -> int:
    try:
        order = session.order
    except ObjectDoesNotExist:
        return fallback_total_amount

    line = order.lines.filter(line_key=f"school-service:{service_uuid}").first()
    if line is None:
        return fallback_total_amount
    return int(line.total_amount)


def build_service_order_source_label(
    *,
    service,
    quantity: int,
    unit_label: str,
    source_label: str = "",
) -> str:
    if source_label:
        return source_label[:180]
    if quantity == 1:
        return service.name[:180]
    return f"{service.name} x {quantity} {unit_label}"[:180]


def build_service_order_defaults(
    *,
    session,
    service,
    quantity: int,
    unit_price: int,
    total_amount: int,
    source_label: str,
    metadata: dict,
):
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
        "total_amount": total_amount,
        "source_label": source_label,
        "paid_at": session.completed_at,
        "metadata": metadata,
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


def ensure_driving_hour_balance_for_order(
    *,
    order: SchoolServiceOrder,
    service: SchoolService,
    category_code: str = "",
) -> None:
    if service.fulfillment_type != SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE:
        return

    DrivingHourBalance.objects.update_or_create(
        service_order=order,
        defaults={
            "user": order.user,
            "school": service.school,
            "service": service,
            "category": get_service_balance_category(
                service,
                category_code=category_code,
            ),
            "purchased_units": order.quantity,
            "unit_label": service.unit_label,
            "expires_at": None,
        },
    )


def ensure_service_order(
    *,
    session,
    service: SchoolService,
    quantity: int,
    unit_price: int,
    total_amount: int,
    source_label: str,
    metadata: dict,
    category_code: str = "",
) -> SchoolServiceOrder:
    defaults = build_service_order_defaults(
        session=session,
        service=service,
        quantity=quantity,
        unit_price=unit_price,
        total_amount=total_amount,
        source_label=source_label,
        metadata=metadata,
    )
    order, created = SchoolServiceOrder.objects.get_or_create(
        checkout_session=session,
        service=service,
        defaults=defaults,
    )
    if not created:
        sync_service_order_snapshot(order, defaults)

    ensure_driving_hour_balance_for_order(
        order=order,
        service=service,
        category_code=category_code,
    )
    return order


@transaction.atomic
def ensure_school_service_order_for_session(session):
    if session.source_type != "school_service":
        return None

    metadata = session.metadata or {}
    if metadata.get("serviceItems"):
        return ensure_standalone_service_orders_for_session(session)

    if not session.source_id:
        return None

    service = get_object_or_404(
        SchoolService.objects.select_related("school").prefetch_related("categories"),
        uuid=session.source_id,
    )
    quantity = int(metadata.get("quantity") or 1)
    unit_price = int(metadata.get("unitPrice") or session.amount)
    order_metadata = {
        "checkoutSessionUuid": str(session.uuid),
        "providerReference": session.provider_reference,
        "schoolUuid": str(service.school.uuid),
        "serviceUuid": str(service.uuid),
        "purchaseContext": metadata.get("purchaseContext") or "STANDALONE",
        "hasSchoolCourse": bool(metadata.get("hasSchoolCourse")),
        "unitLabel": metadata.get("unitLabel") or service.unit_label,
    }

    return ensure_service_order(
        session=session,
        service=service,
        quantity=quantity,
        unit_price=unit_price,
        total_amount=int(metadata.get("serviceAmount") or session.amount),
        source_label=session.source_label,
        metadata=order_metadata,
    )


@transaction.atomic
def ensure_standalone_service_orders_for_session(session) -> list[SchoolServiceOrder]:
    if session.source_type != "school_service":
        return []

    metadata = session.metadata or {}
    service_items = metadata.get("serviceItems") or []
    if not service_items:
        return []

    services_by_uuid = {
        str(service.uuid): service
        for service in SchoolService.objects.select_related("school")
        .prefetch_related("categories")
        .filter(uuid__in=[item.get("uuid") for item in service_items])
    }
    orders = []
    for item in service_items:
        service_uuid = str(item.get("uuid") or "")
        service = services_by_uuid.get(service_uuid)
        if service is None:
            continue

        quantity = int(item.get("quantity") or 1)
        unit_price = int(item.get("unitPrice") or 0)
        gross_total_amount = int(item.get("totalPrice") or unit_price * quantity)
        paid_total_amount = get_paid_total_amount_for_service(
            session=session,
            service_uuid=service_uuid,
            fallback_total_amount=gross_total_amount,
        )
        order_metadata = {
            "checkoutSessionUuid": str(session.uuid),
            "providerReference": session.provider_reference,
            "schoolUuid": str(service.school.uuid),
            "serviceUuid": service_uuid,
            "purchaseContext": item.get("purchaseContext") or "STANDALONE",
            "hasSchoolCourse": bool(item.get("hasSchoolCourse")),
            "serviceType": item.get("serviceType") or service.service_type,
            "fulfillmentType": item.get("fulfillmentType") or service.fulfillment_type,
            "unitLabel": item.get("unitLabel") or service.unit_label,
            "grossTotalAmount": gross_total_amount,
            "paidTotalAmount": paid_total_amount,
            "promotionDiscountAmount": max(gross_total_amount - paid_total_amount, 0),
        }
        orders.append(
            ensure_service_order(
                session=session,
                service=service,
                quantity=quantity,
                unit_price=unit_price,
                total_amount=paid_total_amount,
                source_label=build_service_order_source_label(
                    service=service,
                    quantity=quantity,
                    unit_label=order_metadata["unitLabel"],
                    source_label=item.get("sourceLabel", ""),
                ),
                metadata=order_metadata,
            )
        )

    return orders


@transaction.atomic
def ensure_course_service_orders_for_session(session) -> list[SchoolServiceOrder]:
    if session.source_type != "course_enrollment":
        return []

    metadata = session.metadata or {}
    service_addons = metadata.get("serviceAddons") or []
    if not service_addons:
        return []

    services_by_uuid = {
        str(service.uuid): service
        for service in SchoolService.objects.select_related("school")
        .prefetch_related("categories")
        .filter(uuid__in=[addon.get("uuid") for addon in service_addons])
    }
    category_code = str(metadata.get("courseCategory") or "")
    orders = []
    for addon in service_addons:
        service_uuid = str(addon.get("uuid") or "")
        service = services_by_uuid.get(service_uuid)
        if service is None:
            continue

        quantity = int(addon.get("quantity") or 1)
        unit_price = int(addon.get("unitPrice") or 0)
        gross_total_amount = int(addon.get("totalPrice") or unit_price * quantity)
        paid_total_amount = get_paid_total_amount_for_service(
            session=session,
            service_uuid=service_uuid,
            fallback_total_amount=gross_total_amount,
        )
        order_metadata = {
            "checkoutSessionUuid": str(session.uuid),
            "providerReference": session.provider_reference,
            "schoolUuid": str(service.school.uuid),
            "courseOfferUuid": str(metadata.get("courseOfferUuid") or session.source_id),
            "courseVariantUuid": str(metadata.get("courseVariantUuid") or ""),
            "courseCategory": category_code,
            "serviceUuid": service_uuid,
            "purchaseContext": "COURSE_ADDON",
            "serviceType": addon.get("serviceType") or service.service_type,
            "fulfillmentType": addon.get("fulfillmentType") or service.fulfillment_type,
            "unitLabel": addon.get("unitLabel") or service.unit_label,
            "grossTotalAmount": gross_total_amount,
            "paidTotalAmount": paid_total_amount,
            "promotionDiscountAmount": max(gross_total_amount - paid_total_amount, 0),
        }
        orders.append(
            ensure_service_order(
                session=session,
                service=service,
                quantity=quantity,
                unit_price=unit_price,
                total_amount=paid_total_amount,
                source_label=build_service_order_source_label(
                    service=service,
                    quantity=quantity,
                    unit_label=order_metadata["unitLabel"],
                    source_label=addon.get("sourceLabel", ""),
                ),
                metadata=order_metadata,
                category_code=category_code,
            )
        )

    return orders


def get_school_service_orders(membership):
    """The orders ``membership`` may read and fulfil (QA-28): one queryset for
    the list and the single-order route."""
    return apply_branch_scope_or_unfiled(
        SchoolServiceOrder.objects.filter(school=membership.school), membership
    )
