from dataclasses import dataclass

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
class SchoolServiceCheckoutDetails:
    service: object
    quantity: int
    unit_price: int
    total_amount: int
    source_label: str
    has_school_course: bool


def user_has_school_course(*, user, school) -> bool:
    from apps.schools.models import CourseEnrollment, CourseEnrollmentStatus

    return CourseEnrollment.objects.filter(
        user=user,
        school=school,
        status__in=(
            CourseEnrollmentStatus.ACTIVE,
            CourseEnrollmentStatus.INACTIVE,
        ),
    ).exists()


def build_school_service_source_label(*, service, quantity: int) -> str:
    if quantity == 1:
        return service.name[:180]
    return f"{service.name} x {quantity} {service.unit_label}"[:180]


def resolve_school_service_checkout_details(
    *,
    user,
    service_uuid,
    quantity: int,
) -> SchoolServiceCheckoutDetails:
    from apps.schools.models import SchoolService, SchoolServicePurchaseContext

    service = (
        SchoolService.objects.select_related("school")
        .prefetch_related("categories")
        .filter(
            uuid=service_uuid,
            is_active=True,
            available_standalone=True,
        )
        .first()
    )
    if service is None:
        raise PaymentCheckoutError(
            "Usługa szkoły nie jest dostępna do osobnego zakupu."
        )

    if quantity < service.min_quantity or quantity > service.max_quantity:
        raise PaymentCheckoutError(
            "Wybrana ilość usługi nie mieści się w dozwolonym zakresie."
        )

    has_school_course = user_has_school_course(user=user, school=service.school)
    unit_price = service.get_unit_price_for_quantity(
        quantity,
        purchase_context=SchoolServicePurchaseContext.STANDALONE,
        has_school_course=has_school_course,
    )
    total_amount = unit_price * quantity
    if total_amount <= 0:
        raise PaymentCheckoutError(
            "Usługa szkoły nie ma ceny płatności przez Drively."
        )

    return SchoolServiceCheckoutDetails(
        service=service,
        quantity=quantity,
        unit_price=unit_price,
        total_amount=total_amount,
        source_label=build_school_service_source_label(
            service=service,
            quantity=quantity,
        ),
        has_school_course=has_school_course,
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
    legacy_course_extras=None,
    service_addons=None,
) -> CheckoutResult:
    legacy_course_extras = list(legacy_course_extras or [])
    service_addons = list(service_addons or [])
    course_base_amount = int(
        amount if course_base_amount is None else course_base_amount,
    )
    metadata = {
        "schoolUuid": str(course_offer.school.uuid),
        "courseOfferUuid": str(course_offer.uuid),
        "courseCategory": course_offer.category.code,
        "courseBaseAmount": course_base_amount,
        "legacyCourseExtras": legacy_course_extras,
        "legacyCourseExtrasAmount": sum(
            int(extra["totalPrice"]) for extra in legacy_course_extras
        ),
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
    service_uuid,
    quantity: int = 1,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    details = resolve_school_service_checkout_details(
        user=user,
        service_uuid=service_uuid,
        quantity=quantity,
    )
    service = details.service

    return create_dynamic_checkout_session(
        user=user,
        product_code=SCHOOL_SERVICE_PRODUCT_CODE,
        amount=details.total_amount,
        commission_rate=SCHOOL_SERVICE_COMMISSION_RATE,
        scenario=scenario,
        source_type="school_service",
        source_id=str(service.uuid),
        source_label=details.source_label,
        seller_account=ensure_school_seller_account(service.school),
        metadata={
            "schoolUuid": str(service.school.uuid),
            "serviceUuid": str(service.uuid),
            "serviceType": service.service_type,
            "fulfillmentType": service.fulfillment_type,
            "purchaseContext": "STANDALONE",
            "quantity": details.quantity,
            "unitLabel": service.unit_label,
            "unitPrice": details.unit_price,
            "serviceAmount": details.total_amount,
            "hasSchoolCourse": details.has_school_course,
            "commissionPolicyHint": "school-service-default",
        },
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )
