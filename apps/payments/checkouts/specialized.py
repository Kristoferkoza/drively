from dataclasses import dataclass
from typing import Any

from apps.schools.selectors.services import user_has_school_course

from ..choices import PaymentScenario
from ..constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
    DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
    DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
    SCHOOL_SERVICE_COMMISSION_RATE,
    SCHOOL_SERVICE_PRODUCT_CODE,
)
from ..exceptions import PaymentCheckoutError
from ..seller_accounts import (
    ensure_driver_zone_material_seller_account,
    ensure_school_seller_account,
)
from .creation import create_dynamic_checkout_session
from .types import CheckoutResult


@dataclass(frozen=True)
class SchoolServiceCheckoutItemDetails:
    service: object
    quantity: int
    unit_price: int
    total_amount: int
    source_label: str
    has_school_course: bool


@dataclass(frozen=True)
class SchoolServiceCheckoutDetails:
    service: object
    quantity: int
    unit_price: int
    total_amount: int
    source_label: str
    has_school_course: bool


@dataclass(frozen=True)
class SchoolServiceBundleCheckoutDetails:
    school: object
    items: list[SchoolServiceCheckoutItemDetails]
    total_amount: int
    source_label: str
    has_school_course: bool


def build_school_service_source_label(*, service, quantity: int) -> str:
    if quantity == 1:
        return service.name[:180]
    return f"{service.name} x {quantity} {service.unit_label}"[:180]


def build_school_service_bundle_source_label(
    *,
    school,
    items: list[SchoolServiceCheckoutItemDetails],
) -> str:
    if len(items) == 1:
        return items[0].source_label

    names = ", ".join(item.service.name for item in items[:2])
    if len(items) > 2:
        names = f"{names} + {len(items) - 2}"
    return f"Usługi dodatkowe {school.name}: {names}"[:180]


def normalize_school_service_checkout_items(
    *,
    service_uuid=None,
    quantity: int = 1,
    service_items=None,
) -> list[dict[str, Any]]:
    raw_items = list(service_items or [])
    if not raw_items and service_uuid:
        raw_items = [{"serviceUuid": service_uuid, "quantity": quantity}]

    if not raw_items:
        raise PaymentCheckoutError("Wybierz co najmniej jedną usługę szkoły.")
    if len(raw_items) > 20:
        raise PaymentCheckoutError("W jednym koszyku możesz wybrać maksymalnie 20 usług.")

    normalized_items = []
    seen_service_uuids = set()
    for item in raw_items:
        raw_uuid = item.get("serviceUuid") or item.get("service_uuid") or item.get("uuid")
        service_uuid_value = str(raw_uuid or "").strip()
        if not service_uuid_value:
            raise PaymentCheckoutError("Wybierz usługę szkoły.")
        if service_uuid_value in seen_service_uuids:
            raise PaymentCheckoutError("Ta sama usługa może wystąpić w koszyku tylko raz.")

        item_quantity = int(item.get("quantity") or 1)
        normalized_items.append(
            {
                "serviceUuid": service_uuid_value,
                "quantity": item_quantity,
            }
        )
        seen_service_uuids.add(service_uuid_value)

    return normalized_items


def serialize_school_service_checkout_item(
    item: SchoolServiceCheckoutItemDetails,
) -> dict[str, Any]:
    service = item.service
    return {
        "uuid": str(service.uuid),
        "name": service.name,
        "serviceType": service.service_type,
        "fulfillmentType": service.fulfillment_type,
        "purchaseContext": "STANDALONE",
        "quantity": item.quantity,
        "unitLabel": service.unit_label,
        "unitPrice": item.unit_price,
        "totalPrice": item.total_amount,
        "hasSchoolCourse": item.has_school_course,
    }


def resolve_school_service_checkout_bundle_details(
    *,
    user,
    service_items=None,
    service_uuid=None,
    quantity: int = 1,
) -> SchoolServiceBundleCheckoutDetails:
    from apps.schools.models import SchoolService, SchoolServicePurchaseContext

    normalized_items = normalize_school_service_checkout_items(
        service_uuid=service_uuid,
        quantity=quantity,
        service_items=service_items,
    )
    requested_uuids = [item["serviceUuid"] for item in normalized_items]
    services_by_uuid = {
        str(service.uuid): service
        for service in SchoolService.objects.select_related("school")
        .prefetch_related("categories")
        .filter(
            uuid__in=requested_uuids,
            is_active=True,
            available_standalone=True,
            standalone_price__gt=0,
        )
    }
    if len(services_by_uuid) != len(requested_uuids):
        raise PaymentCheckoutError(
            "Jedna z usług szkoły nie jest dostępna do osobnego zakupu."
        )

    schools = {services_by_uuid[item_uuid].school_id for item_uuid in requested_uuids}
    if len(schools) != 1:
        raise PaymentCheckoutError("W jednym koszyku możesz kupić usługi tylko jednej szkoły.")

    school = services_by_uuid[requested_uuids[0]].school
    has_school_course = user_has_school_course(user=user, school=school)
    checkout_items = []
    for normalized_item in normalized_items:
        service = services_by_uuid[normalized_item["serviceUuid"]]
        item_quantity = normalized_item["quantity"]
        if item_quantity < service.min_quantity or item_quantity > service.max_quantity:
            raise PaymentCheckoutError(
                f"Wybrana ilość usługi {service.name} nie mieści się w dozwolonym zakresie."
            )

        unit_price = service.get_unit_price_for_quantity(
            item_quantity,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
            has_school_course=has_school_course,
        )
        total_amount = unit_price * item_quantity
        if total_amount <= 0:
            raise PaymentCheckoutError(
                f"Usługa {service.name} nie ma ceny płatności przez Drively."
            )

        checkout_items.append(
            SchoolServiceCheckoutItemDetails(
                service=service,
                quantity=item_quantity,
                unit_price=unit_price,
                total_amount=total_amount,
                source_label=build_school_service_source_label(
                    service=service,
                    quantity=item_quantity,
                ),
                has_school_course=has_school_course,
            )
        )

    total_amount = sum(item.total_amount for item in checkout_items)
    return SchoolServiceBundleCheckoutDetails(
        school=school,
        items=checkout_items,
        total_amount=total_amount,
        source_label=build_school_service_bundle_source_label(
            school=school,
            items=checkout_items,
        ),
        has_school_course=has_school_course,
    )


def resolve_school_service_checkout_details(
    *,
    user,
    service_uuid,
    quantity: int,
) -> SchoolServiceCheckoutDetails:
    bundle_details = resolve_school_service_checkout_bundle_details(
        user=user,
        service_uuid=service_uuid,
        quantity=quantity,
    )
    item = bundle_details.items[0]
    return SchoolServiceCheckoutDetails(
        service=item.service,
        quantity=item.quantity,
        unit_price=item.unit_price,
        total_amount=item.total_amount,
        source_label=item.source_label,
        has_school_course=item.has_school_course,
    )


def create_course_enrollment_checkout(
    *,
    user,
    course_offer,
    amount: int,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    source_label: str = "",
    course_variant=None,
    course_base_amount: int | None = None,
    service_addons=None,
) -> CheckoutResult:
    service_addons = list(service_addons or [])
    course_base_amount = int(
        amount if course_base_amount is None else course_base_amount,
    )
    metadata = {
        "schoolUuid": str(course_offer.school.uuid),
        "courseOfferUuid": str(course_offer.uuid),
        "courseCategory": course_offer.category.code,
        "courseBaseAmount": course_base_amount,
        "serviceAddons": service_addons,
        "serviceAddonsAmount": sum(
            int(addon["totalPrice"]) for addon in service_addons
        ),
        "courseEnrollmentAmount": int(amount),
        "commissionPolicyHint": "course-enrollment-default",
    }
    if course_variant is not None:
        metadata.update(
            {
                "courseVariantUuid": str(course_variant.uuid),
                "courseVariantName": course_variant.name,
            }
        )

    return create_dynamic_checkout_session(
        user=user,
        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
        amount=amount,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        scenario=scenario,
        source_type="course_enrollment",
        source_id=str(course_offer.uuid),
        source_label=source_label or course_offer.display_name,
        seller_account=ensure_school_seller_account(course_offer.school),
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
    )


def create_driver_zone_material_checkout(
    *,
    user,
    post,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    if not post.price_amount:
        raise PaymentCheckoutError("Materiał nie ma ceny płatności przez Drively.")

    return create_dynamic_checkout_session(
        user=user,
        product_code=DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
        amount=int(post.price_amount),
        commission_rate=DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
        scenario=scenario,
        source_type="driver_zone_material",
        source_id=str(post.uuid),
        source_label=post.title,
        seller_account=ensure_driver_zone_material_seller_account(post),
        metadata={"postUuid": str(post.uuid), "authorName": post.author_name},
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


def create_school_service_checkout(
    *,
    user,
    service_uuid=None,
    quantity: int = 1,
    service_items=None,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    details = resolve_school_service_checkout_bundle_details(
        user=user,
        service_uuid=service_uuid,
        quantity=quantity,
        service_items=service_items,
    )
    primary_item = details.items[0]
    service_items_payload = [
        serialize_school_service_checkout_item(item) for item in details.items
    ]
    metadata = {
        "schoolUuid": str(details.school.uuid),
        "purchaseContext": "STANDALONE",
        "serviceItems": service_items_payload,
        "serviceItemsAmount": details.total_amount,
        "hasSchoolCourse": details.has_school_course,
        "commissionPolicyHint": "school-service-default",
    }
    if len(details.items) == 1:
        service = primary_item.service
        metadata.update(
            {
                "serviceUuid": str(service.uuid),
                "serviceType": service.service_type,
                "fulfillmentType": service.fulfillment_type,
                "quantity": primary_item.quantity,
                "unitLabel": service.unit_label,
                "unitPrice": primary_item.unit_price,
                "serviceAmount": primary_item.total_amount,
            }
        )

    source_id = (
        str(primary_item.service.uuid)
        if len(details.items) == 1
        else str(details.school.uuid)
    )

    return create_dynamic_checkout_session(
        user=user,
        product_code=SCHOOL_SERVICE_PRODUCT_CODE,
        amount=details.total_amount,
        commission_rate=SCHOOL_SERVICE_COMMISSION_RATE,
        scenario=scenario,
        source_type="school_service",
        source_id=source_id,
        source_label=details.source_label,
        seller_account=ensure_school_seller_account(details.school),
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )
