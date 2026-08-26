import ipaddress

from .choices import (
    PaymentAccessMode,
    PaymentCheckoutConsentType,
    PaymentProductType,
)
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutConsent, PaymentCheckoutSession, PaymentProduct

CHECKOUT_CONSENT_VERSION = "2026-08"


CHECKOUT_CONSENT_DEFINITIONS = {
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS: {
        "label": "Regulamin i polityka prywatności",
        "statement": "Akceptuję regulamin Drively oraz politykę prywatności.",
    },
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS: {
        "label": "Rozpoczęcie dostępu cyfrowego",
        "statement": (
            "Wyrażam zgodę na rozpoczęcie dostarczania treści lub usługi "
            "cyfrowej przed upływem terminu odstąpienia od umowy."
        ),
    },
    PaymentCheckoutConsentType.REFUND_POLICY: {
        "label": "Polityka odstąpienia i zwrotów",
        "statement": (
            "Przyjmuję do wiadomości zasady odstąpienia od umowy, reklamacji "
            "i wyjątkowych zwrotów opisane dla kupowanego produktu."
        ),
    },
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL: {
        "label": "Automatyczne odnowienie subskrypcji",
        "statement": (
            "Rozumiem, że subskrypcja odnawia się automatycznie, a anulowanie "
            "zatrzymuje kolejne odnowienia bez skracania bieżącego opłaconego okresu."
        ),
    },
}


def normalize_checkout_consent_types(value) -> set[str]:
    if not value:
        return set()
    return {str(item).strip() for item in value if str(item).strip()}


def get_checkout_request_ip_address(request) -> str:
    # The client picks whatever it wants to send as X-Forwarded-For, so the
    # value is only trustworthy after it parses as an actual IP address.
    # Anything else (forged, empty, malformed) falls through to REMOTE_ADDR,
    # and an unparsable REMOTE_ADDR becomes "" rather than reaching the model:
    # PaymentCheckoutConsent.ip_address is a GenericIPAddressField, and a
    # malformed value there fails on save() instead of at this boundary.
    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip()
    candidate = forwarded_for or request.META.get("REMOTE_ADDR", "")
    try:
        return str(ipaddress.ip_address(candidate))
    except ValueError:
        return ""


def get_checkout_request_user_agent(request) -> str:
    return request.META.get("HTTP_USER_AGENT", "")


# DIGITAL_CONTENT_ACCESS was written for materials and subscriptions, where
# "treść lub usługa cyfrowa" is literally true. A driving course or a school
# service is not digital content, so recording that same sentence as the
# evidence of a course/service-start request would misdescribe what the buyer
# actually agreed to. The consent *type* is still DIGITAL_CONTENT_ACCESS
# (same gate, same mechanism as materials/subscriptions); only the label and
# statement text are overridden per product type so the stored evidence names
# the right thing and the right consequence (art. 21 ust. 2 u.p.k.: payment for
# what was already performed by the time of withdrawal).
CHECKOUT_CONSENT_DEFINITION_OVERRIDES = {
    (PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS, PaymentProductType.COURSE_ENROLLMENT): {
        "label": "Rozpoczęcie szkolenia przed terminem odstąpienia",
        "statement": (
            "Żądam rozpoczęcia szkolenia przed upływem terminu odstąpienia od "
            "umowy. Wiem, że w razie odstąpienia zapłacę za zajęcia "
            "zrealizowane do chwili odstąpienia."
        ),
    },
    (PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS, PaymentProductType.SCHOOL_SERVICE): {
        "label": "Rozpoczęcie realizacji usługi przed terminem odstąpienia",
        "statement": (
            "Żądam rozpoczęcia realizacji usługi przed upływem terminu "
            "odstąpienia od umowy. Wiem, że w razie odstąpienia zapłacę za "
            "część usługi zrealizowaną do chwili odstąpienia."
        ),
    },
}


def get_checkout_consent_definition(consent_type: str, product_type: str = "") -> dict:
    definition = CHECKOUT_CONSENT_DEFINITION_OVERRIDES.get(
        (consent_type, product_type),
        CHECKOUT_CONSENT_DEFINITIONS[consent_type],
    )
    return {
        "consentType": consent_type,
        "version": CHECKOUT_CONSENT_VERSION,
        "label": definition["label"],
        "statement": definition["statement"],
    }


# Art. 15 ust. 3 and art. 21 ust. 2 u.p.k. require an explicit consumer request
# to start performance before the withdrawal deadline; without it, art. 36 pkt
# 1 lit. b entitles the consumer to a full refund even after performance has
# started. The same request applies whether what starts is a digital material,
# a course enrollment or a school service - none of them can be undone once
# delivered, so all three need it before checkout can proceed.
EARLY_PERFORMANCE_REQUEST_PRODUCT_TYPES = (
    PaymentProductType.DRIVER_ZONE_MATERIAL,
    PaymentProductType.COURSE_ENROLLMENT,
    PaymentProductType.SCHOOL_SERVICE,
)


def get_required_checkout_consent_types(product: PaymentProduct) -> list[str]:
    consent_types = [
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
    ]

    if product.access_mode == PaymentAccessMode.SUBSCRIPTION:
        consent_types.extend(
            (
                PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
                PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
            )
        )
    elif product.product_type in EARLY_PERFORMANCE_REQUEST_PRODUCT_TYPES:
        consent_types.append(PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS)

    return list(dict.fromkeys(consent_types))


def get_required_checkout_consents(product: PaymentProduct) -> list[dict]:
    return [
        get_checkout_consent_definition(consent_type, product.product_type)
        for consent_type in get_required_checkout_consent_types(product)
    ]


def validate_checkout_consents(
    *,
    product: PaymentProduct,
    accepted_consents,
) -> set[str]:
    accepted = normalize_checkout_consent_types(accepted_consents)
    required = set(get_required_checkout_consent_types(product))
    missing = sorted(required - accepted)
    if missing:
        raise PaymentCheckoutError(
            "Zaakceptuj wymagane zgody checkoutu przed utworzeniem płatności."
        )
    return accepted


def record_checkout_consents(
    *,
    session: PaymentCheckoutSession,
    accepted_consents,
    ip_address: str = "",
    user_agent: str = "",
) -> list[PaymentCheckoutConsent]:
    accepted = normalize_checkout_consent_types(accepted_consents)
    consent_records = []
    for consent_type in get_required_checkout_consent_types(session.product):
        if consent_type not in accepted:
            continue
        definition = get_checkout_consent_definition(
            consent_type,
            session.product.product_type,
        )
        consent, _created = PaymentCheckoutConsent.objects.update_or_create(
            checkout_session=session,
            consent_type=consent_type,
            version=definition["version"],
            defaults={
                "label": definition["label"],
                "statement": definition["statement"],
                "ip_address": ip_address or None,
                "user_agent": user_agent[:255],
                "metadata": {
                    "productCode": session.product.code,
                    "priceCode": session.price.code if session.price_id else "",
                    "sourceType": session.source_type,
                    "sourceId": session.source_id,
                },
            },
        )
        consent_records.append(consent)
    return consent_records
