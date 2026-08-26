from ..choices import PaymentScenario
from ..constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
    DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
    DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
)
from ..exceptions import PaymentCheckoutError
from ..seller_accounts import (
    ensure_driver_zone_material_seller_account,
    get_school_seller_account_for_sale,
)
from .creation import create_dynamic_checkout_session
from .types import CheckoutResult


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
    theory_option=None,
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    service_addons = list(service_addons or [])
    theory_option = dict(theory_option or {})
    course_base_amount = int(
        amount if course_base_amount is None else course_base_amount,
    )
    metadata = {
        "schoolUuid": str(course_offer.school.uuid),
        "courseOfferUuid": str(course_offer.uuid),
        "courseCategory": course_offer.category.code,
        "courseBaseAmount": course_base_amount,
        "serviceAddons": service_addons,
        "theoryOption": theory_option,
        "serviceAddonsAmount": sum(int(addon["totalPrice"]) for addon in service_addons),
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
        seller_account=get_school_seller_account_for_sale(course_offer.school),
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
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
