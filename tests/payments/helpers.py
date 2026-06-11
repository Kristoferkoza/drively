from rest_framework.test import APIClient

from apps.payments.choices import PaymentCheckoutConsentType

SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]

MATERIAL_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def subscription_checkout_payload(price_code: str, **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


def material_checkout_payload(source_uuid, **overrides):
    return {
        "sourceType": "driver_zone_material",
        "sourceUuid": str(source_uuid),
        "acceptedConsents": MATERIAL_CHECKOUT_CONSENTS,
        **overrides,
    }
