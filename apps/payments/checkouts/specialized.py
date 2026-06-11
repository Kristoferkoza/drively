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
    ensure_school_seller_account,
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
) -> CheckoutResult:
    return create_dynamic_checkout_session(
        user=user,
        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
        amount=amount,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        scenario=scenario,
        source_type="course_enrollment",
        source_id=str(course_offer.uuid),
        source_label=course_offer.display_name,
        seller_account=ensure_school_seller_account(course_offer.school),
        metadata={
            "schoolUuid": str(course_offer.school.uuid),
            "courseOfferUuid": str(course_offer.uuid),
            "commissionPolicyHint": "course-enrollment-default",
        },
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
