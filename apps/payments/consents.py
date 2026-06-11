from .choices import (
    PaymentAccessMode,
    PaymentCheckoutConsentType,
    PaymentProductType,
)
from .exceptions import PaymentCheckoutError
from .models import PaymentCheckoutConsent, PaymentCheckoutSession, PaymentProduct


CHECKOUT_CONSENT_VERSION = "2026-06"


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


def get_checkout_consent_definition(consent_type: str) -> dict:
    definition = CHECKOUT_CONSENT_DEFINITIONS[consent_type]
    return {
        "consentType": consent_type,
        "version": CHECKOUT_CONSENT_VERSION,
        "label": definition["label"],
        "statement": definition["statement"],
    }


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
    elif product.product_type == PaymentProductType.DRIVER_ZONE_MATERIAL:
        consent_types.append(PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS)

    return list(dict.fromkeys(consent_types))


def get_required_checkout_consents(product: PaymentProduct) -> list[dict]:
    return [
        get_checkout_consent_definition(consent_type)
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
        definition = get_checkout_consent_definition(consent_type)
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
