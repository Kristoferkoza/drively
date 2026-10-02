from django.db import transaction

from ..choices import PaymentScenario
from ..constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
)
from ..seller_accounts import get_school_seller_account_for_sale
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

    # One transaction, so the seller check holds its lock until the session is written.
    with transaction.atomic():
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
